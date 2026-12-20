import { createServer } from "node:net";
import { describe, expect, it } from "vitest";
import { compile, run } from "../dist/index.js";
import { RUNTIME_SOURCE } from "../dist/runtime.js";

function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port = typeof address === "object" && address ? address.port : 0;
      probe.close(() => resolvePort(port));
    });
  });
}

interface VirtualFile {
  source: string;
}

function virtualResolver(files: Map<string, VirtualFile>, calls: Array<[string, string | undefined]>) {
  return (specifier: string, from?: string) => {
    calls.push([specifier, from]);
    const base = from ?? "";
    const target = resolvePath(base, specifier);
    const file = files.get(target);
    if (!file) throw new Error(`ENOENT: ${target}`);
    return { source: file.source, filename: target };
  };
}

/** Мини-аналог path.resolve(dirname(from), specifier) без привязки к платформе. */
function resolvePath(from: string, specifier: string): string {
  const slash = from.lastIndexOf("/");
  const dir = slash >= 0 ? from.slice(0, slash) : "";
  const joined = specifier.startsWith("/") ? specifier : `${dir}/${specifier}`;
  const parts: string[] = [];
  for (const part of joined.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}

describe("use: вложенные, повторные и циклические локальные модули", () => {
  it("передаёт from и разрешает вложенный относительный use", () => {
    const root = "/project";
    const main = `${root}/main.kuza`;
    const a = `${root}/lib/a.kuza`;
    const b = `${root}/lib/b.kuza`;
    const files = new Map<string, VirtualFile>([
      [main, { source: 'use "./lib/a.kuza";\nlog >> greet<"kuza">;' }],
      [
        a,
        {
          source:
            'use "./b.kuza";\nfunc greet<name> >> [\n  return label<name>;\n];',
        },
      ],
      [
        b,
        {
          source:
            'func label<value> >> [\n  return "hi " + value;\n];',
        },
      ],
    ]);
    const calls: Array<[string, string | undefined]> = [];
    const result = compile(files.get(main)!.source, {
      mode: "body",
      filename: main,
      resolveModule: virtualResolver(files, calls),
    });

    expect(result.ok).toBe(true);
    expect(calls).toEqual([
      ["./lib/a.kuza", main],
      ["./b.kuza", a],
    ]);
    expect(result.code).toContain("function greet(name)");
    expect(result.code).toContain("function label(value)");
    expect(result.code).toContain('greet("kuza")');
  });

  it("подключает общий модуль один раз (ромбовидный импорт)", () => {
    const root = "/project";
    const main = `${root}/main.kuza`;
    const a = `${root}/a.kuza`;
    const b = `${root}/b.kuza`;
    const common = `${root}/common.kuza`;
    const files = new Map<string, VirtualFile>([
      [main, { source: 'use "./a.kuza";\nuse "./b.kuza";\nlog >> greet<"x">;' }],
      [a, { source: 'use "./common.kuza";\nfunc greet<name> >> [\n  return label<name>;\n];' }],
      [b, { source: 'use "./common.kuza";\nfunc shout<name> >> [\n  return label<name>;\n];' }],
      [common, { source: 'func label<value> >> [\n  return "[" + value + "]";\n];' }],
    ]);
    const calls: Array<[string, string | undefined]> = [];
    const result = compile(files.get(main)!.source, {
      mode: "body",
      filename: main,
      resolveModule: virtualResolver(files, calls),
    });

    expect(result.ok).toBe(true);
    expect(result.code.match(/function label\(/g)).toHaveLength(1);
    expect(result.code.match(/function greet\(/g)).toHaveLength(1);
    expect(result.code.match(/function shout\(/g)).toHaveLength(1);
    expect(calls.filter(([spec]) => spec === "./common.kuza").length).toBeLessThanOrEqual(2);
  });

  it("не зацикливается на взаимном импорте", () => {
    const root = "/project";
    const main = `${root}/main.kuza`;
    const a = `${root}/a.kuza`;
    const b = `${root}/b.kuza`;
    const files = new Map<string, VirtualFile>([
      [main, { source: 'use "./a.kuza";\nlog >> one<"x">;' }],
      [a, { source: 'use "./b.kuza";\nfunc one<value> >> [\n  return two<value>;\n];' }],
      [b, { source: 'use "./a.kuza";\nuse "./b.kuza";\nfunc two<value> >> [\n  return "ok " + value;\n];' }],
    ]);
    const calls: Array<[string, string | undefined]> = [];
    const result = compile(files.get(main)!.source, {
      mode: "body",
      filename: main,
      resolveModule: virtualResolver(files, calls),
    });

    expect(result.ok).toBe(true);
    expect(result.code.match(/function one\(/g)).toHaveLength(1);
    expect(result.code.match(/function two\(/g)).toHaveLength(1);
  });

  it("пробрасывает ошибку чтения отсутствующего модуля как диагностику", () => {
    const result = compile('use "./missing.kuza";', {
      mode: "body",
      filename: "/project/main.kuza",
      resolveModule: () => {
        throw new Error("ENOENT: missing file");
      },
    });
    expect(result.ok).toBe(false);
    expect(result.errors[0]!.message).toContain("ENOENT");
  });
});

describe("переменные затеняют команды без аргументов", () => {
  it("id как переменная не превращается в uuid", async () => {
    const result = await run(':id = "abc";\nlog >> id;');
    expect(result.ok).toBe(true);
    expect(result.output.map((entry) => entry.message)).toEqual(["abc"]);
  });

  it("параметр функции с именем id читается как параметр", async () => {
    const result = await run('func show<id> >> [\n  return id;\n];\nlog >> show<"p">;');
    expect(result.ok).toBe(true);
    expect(result.output.map((entry) => entry.message)).toEqual(["p"]);
  });

  it("внешняя переменная id видна внутри лямбды", async () => {
    const result = await run(
      ':id = "outer";\n:xs = map >> <[1, 2], (v) -> id + v>;\nlog >> xs;',
    );
    expect(result.ok).toBe(true);
    expect(result.output[0]!.message.replace(/\s+/g, "")).toBe('["outer1","outer2"]');
  });

  it("uuid без объявления по-прежнему вызывает команду", async () => {
    const result = await run(":key = uuid;\nlog >> key;");
    expect(result.ok).toBe(true);
    expect(result.output[0]!.message).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("now как переменная перекрывает команду времени", async () => {
    const result = await run(':now = "custom";\nlog >> now;');
    expect(result.ok).toBe(true);
    expect(result.output.map((entry) => entry.message)).toEqual(["custom"]);
  });
});

describe("изоляция запусков run()", () => {
  it("не трогает globalThis.__kzImport", async () => {
    const host = globalThis as unknown as { __kzImport?: unknown };
    const sentinel = () => Promise.resolve({});
    const previous = host.__kzImport;
    host.__kzImport = sentinel;
    try {
      const result = await run('use "node:path";\nlog >> path.basename<"/a/b.txt">;');
      expect(result.ok).toBe(true);
      expect(result.output.map((entry) => entry.message)).toEqual(["b.txt"]);
      expect(host.__kzImport).toBe(sentinel);
      expect(RUNTIME_SOURCE).not.toContain("globalThis.__kzImport");
    } finally {
      if (previous === undefined) delete host.__kzImport;
      else host.__kzImport = previous;
    }
  });

  it("параллельные run() не смешивают вывод", async () => {
    const [first, second] = await Promise.all([
      run('log >> "A-start";\nwait >> 40;\nlog >> "A-end";'),
      run('log >> "B-start";\nwait >> 5;\nlog >> "B-end";'),
    ]);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.output.map((entry) => entry.message)).toEqual(["A-start", "A-end"]);
    expect(second.output.map((entry) => entry.message)).toEqual(["B-start", "B-end"]);
  });

  it("серверный рантайм использует AsyncLocalStorage, а не общую переменную", () => {
    expect(RUNTIME_SOURCE).toContain("AsyncLocalStorage");
    expect(RUNTIME_SOURCE).not.toContain("__kz.__serverContext = {");
  });
});

describe("серверный рантайм: контекст параллельных запросов", () => {
  it("обработчики с await видят свои param/query, ошибки не раскрываются", async () => {
    const loader = new Function("__kzImport", `${RUNTIME_SOURCE}\nreturn __kz;`) as (
      importer: (specifier: string) => Promise<unknown>,
    ) => {
      serverRoute: (method: string, path: string, handler: () => unknown) => void;
      serverParam: (name: string) => string;
      serverQuery: (name: string) => string;
      serverRespond: (payload: unknown, status?: number) => unknown;
      serverListen: (port: number) => Promise<{
        close: (callback?: () => void) => void;
        closeAllConnections?: () => void;
      }>;
    };
    const runtime = loader((specifier: string) => import(specifier));
    runtime.serverRoute("GET", "/slow/:id", async () => {
      const id = runtime.serverParam("id");
      const q = runtime.serverQuery("q");
      await new Promise((done) => setTimeout(done, 30));
      runtime.serverRespond({ id, q }, 200);
    });
    runtime.serverRoute("GET", "/boom", async () => {
      await new Promise((done) => setTimeout(done, 5));
      throw new Error("secret-internal-detail");
    });

    const port = await freePort();
    const server = await runtime.serverListen(port);
    const originalError = console.error;
    const logged: string[] = [];
    console.error = (...args: unknown[]) => {
      logged.push(args.map(String).join(" "));
    };
    try {
      const ids = Array.from({ length: 10 }, (_, index) => `u${index}`);
      const results = await Promise.all(
        ids.map(async (id) => {
          const res = await fetch(`http://127.0.0.1:${port}/slow/${id}?q=q-${id}`);
          return { expected: id, status: res.status, body: await res.json() };
        }),
      );
      for (const result of results) {
        expect(result.status).toBe(200);
        expect(result.body).toEqual({ id: result.expected, q: `q-${result.expected}` });
      }

      const failed = await fetch(`http://127.0.0.1:${port}/boom`);
      expect(failed.status).toBe(500);
      const text = await failed.text();
      expect(text).toBe("Internal server error");
      expect(text).not.toContain("secret-internal-detail");
      expect(logged.join("\n")).toContain("secret-internal-detail");
    } finally {
      console.error = originalError;
      await new Promise<void>((done) => {
        server.close(() => done());
        server.closeAllConnections?.();
      });
    }
  }, 15_000);
});

describe("use разворачивает CommonJS/default-экспорт", () => {
  function runtimeWith(importer: (specifier: string) => Promise<unknown>) {
    const loader = new Function("__kzImport", `${RUNTIME_SOURCE}\nreturn __kz;`) as (
      i: (specifier: string) => Promise<unknown>,
    ) => { use: (specifier: string) => Promise<unknown> };
    return loader(importer);
  }

  it("возвращает default, если он покрывает все именованные экспорты", async () => {
    const fn = Object.assign(() => "called", { helper: 1 });
    const runtime = runtimeWith(async () => ({ default: fn, helper: 1 }));
    expect(await runtime.use("dayjs")).toBe(fn);
  });

  it("возвращает default, когда других экспортов нет", async () => {
    const value = () => 1;
    const runtime = runtimeWith(async () => ({ default: value }));
    expect(await runtime.use("pkg")).toBe(value);
  });

  it("возвращает namespace, если default не покрывает все экспорты", async () => {
    const loaded = { default: { only: 1 }, z: 1, other: 2 };
    const runtime = runtimeWith(async () => loaded);
    expect(await runtime.use("zod")).toBe(loaded);
  });

  it("не разворачивает namespace без default", async () => {
    const loaded = { readFile: () => "", join: () => "" };
    const runtime = runtimeWith(async () => loaded);
    expect(await runtime.use("node:path")).toBe(loaded);
  });

  it("не разворачивает примитивный default", async () => {
    const loaded = { default: 42, named: 1 };
    const runtime = runtimeWith(async () => loaded);
    expect(await runtime.use("pkg")).toBe(loaded);
  });
});
