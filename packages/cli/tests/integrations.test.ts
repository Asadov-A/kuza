import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  ROADMAP_INTEGRATIONS,
  VERIFIED_INTEGRATIONS,
  allIntegrations,
  integrationFiles,
  verifiedIntegrations,
} from "../dist/integrations/index.js";
import { installProject } from "../dist/scaffold.js";

const CLI = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const ROOT_MODULES = join(ROOT, "node_modules");
const tempDirs: string[] = [];
const children: ChildProcess[] = [];

function tempProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "kuza-integrations-"));
  tempDirs.push(dir);
  return dir;
}

/** Временный проект должен видеть настоящие пакеты из node_modules репозитория. */
function linkNodeModules(dir: string): void {
  symlinkSync(ROOT_MODULES, join(dir, "node_modules"), "junction");
}

function runCli(cwd: string, args: string[], env: NodeJS.ProcessEnv = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    timeout: 30_000,
    env: { ...process.env, NO_COLOR: "1", ...env },
  });
}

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

async function waitForUrl(url: string, logs: () => string): Promise<void> {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      await fetch(url);
      return;
    } catch {
      /* сервер ещё стартует */
    }
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error(`Server did not start: ${url}\n${logs()}`);
}

async function stopChild(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.killed) return;
  await new Promise<void>((done) => {
    const timer = setTimeout(done, 1500);
    child.once("exit", () => {
      clearTimeout(timer);
      done();
    });
    child.kill();
  });
}

afterEach(async () => {
  for (const child of children.splice(0)) await stopChild(child);
  for (const dir of tempDirs.splice(0)) {
    try {
      const link = join(dir, "node_modules");
      if (existsSync(link)) rmSync(link, { recursive: true, force: true });
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* Windows может недолго держать файл после kill */
    }
  }
});

describe("каталог интеграций", () => {
  it("ids уникальны, verified и roadmap не пересекаются", () => {
    const ids = allIntegrations().map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const verified = verifiedIntegrations();
    expect(verified).toHaveLength(VERIFIED_INTEGRATIONS.length);
    expect(verified.length).toBeGreaterThan(0);
    for (const item of verified) {
      expect(item.status).toBe("verified");
      expect(item.testedWith).toBeTruthy();
      expect(item.docs).toContain(`docs/integrations/${item.id}.md`);
      expect(item.files).toBeTruthy();
      expect(item.limitations.length).toBeGreaterThan(0);
      expect(item.verification?.length ?? 0).toBeGreaterThan(0);
    }
    for (const item of ROADMAP_INTEGRATIONS) {
      expect(["candidate", "planned"]).toContain(item.status);
      expect(item.gap).toBeTruthy();
      expect(item.files).toBeUndefined();
    }
  });

  it("версии testedWith совпадают с реально установленными пакетами", () => {
    for (const item of VERIFIED_INTEGRATIONS) {
      const pkg = JSON.parse(
        readFileSync(join(ROOT_MODULES, item.packageName, "package.json"), "utf8"),
      ) as { version: string };
      expect(item.testedWith).toBe(pkg.version);
    }
  });

  it("у каждой verified-интеграции есть синхронизированная документация", () => {
    const catalog = readFileSync(join(ROOT, "docs", "integrations", "README.md"), "utf8");
    for (const item of VERIFIED_INTEGRATIONS) {
      expect(item.docs).toBe(`docs/integrations/${item.id}.md`);
      const doc = readFileSync(join(ROOT, item.docs!), "utf8");
      expect(doc).toContain(`\`${item.status}\``);
      expect(doc).toContain(item.testedWith!);
      expect(doc).toContain(item.packageName);
      expect(doc).toContain("kuza integrate");
      expect(catalog).toContain(`\`${item.id}\``);
    }
  });

  it("сгенерированные примеры .kuza компилируются", async () => {
    const { compile } = await import("kuza-core");
    for (const item of VERIFIED_INTEGRATIONS) {
      const files = integrationFiles(item, {
        detection: {
          dir: "/tmp/app",
          kind: "empty",
          existingKuza: false,
          hasProjectMarkers: false,
          markers: [],
          kuzaMarkers: [],
          frameworks: [],
          languages: [],
          dependencies: [],
          workspacePatterns: [],
          isWorkspaceRoot: false,
          isWorkspacePackage: false,
          notes: [],
          ignoredFiles: [],
        },
      });
      for (const file of files) {
        if (!file.path.endsWith(".kuza")) continue;
        const result = compile(file.content, { mode: "body", filename: file.path });
        expect(result.ok, `${item.id}: ${result.errors[0]?.message}`).toBe(true);
      }
    }
  });
});

describe("kuza integrations и отказ для непроверенных", () => {
  it("kuza integrations --json отдаёт каталог с verified и roadmap", () => {
    const dir = tempProject();
    const result = runCli(dir, ["integrations", "--json"]);
    expect(result.status).toBe(0);
    const data = JSON.parse(result.stdout) as {
      verified: Array<{ id: string; status: string }>;
      roadmap: Array<{ id: string; status: string }>;
    };
    expect(data.verified.map((item) => item.id).sort()).toEqual(
      VERIFIED_INTEGRATIONS.map((item) => item.id).sort(),
    );
    expect(data.roadmap).toHaveLength(ROADMAP_INTEGRATIONS.length);
    for (const item of data.roadmap) expect(["candidate", "planned"]).toContain(item.status);
  });

  it("kuza integrate отказывает для candidate/planned и неизвестных id", () => {
    const dir = tempProject();
    const vite = installProject(dir, { mode: "integration", integrations: ["vite"] });
    expect(vite.ok).toBe(false);
    expect(vite.message).toMatch(/candidate/i);
    expect(existsSync(join(dir, "package.json"))).toBe(false);

    const unknown = installProject(dir, { mode: "integration", integrations: ["does-not-exist"] });
    expect(unknown.ok).toBe(false);
    expect(unknown.message).toMatch(/Unknown integration/);
    expect(existsSync(join(dir, "package.json"))).toBe(false);
  });

  it("kuza integrate zod --json ставит зависимость и не перезаписывает файлы", () => {
    const dir = tempProject();
    const first = runCli(dir, ["integrate", "zod", "--json"]);
    expect(first.status).toBe(0);
    const report = JSON.parse(first.stdout);
    expect(report.ok).toBe(true);
    expect(report.integrations[0]).toMatchObject({ id: "zod", status: "verified" });
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    expect(pkg.dependencies.zod).toBe("^4.0.0");
    expect(pkg.dependencies["kuza-lang"]).toMatch(/^\^0\.5\./);

    const schemaPath = join(dir, "kuza", "integrations", "zod", "schema.kuza");
    writeFileSync(schemaPath, "// my edits\n", "utf8");
    const second = installProject(dir, { mode: "integration", integrations: ["zod"] });
    expect(second.ok).toBe(true);
    expect(second.skipped).toContain("kuza/integrations/zod/schema.kuza");
    expect(readFileSync(schemaPath, "utf8")).toBe("// my edits\n");
  });
});

describe("реальные пакеты: zod и dayjs", () => {
  it("zod: сгенерированная схема запускается и валидирует данные", () => {
    const dir = tempProject();
    const report = installProject(dir, { mode: "integration", integrations: ["zod"] });
    expect(report.ok).toBe(true);
    linkNodeModules(dir);
    const result = runCli(dir, ["run", "kuza/integrations/zod/schema.kuza"]);
    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(result.stdout).toContain("valid user: Ava <ava@example.com>");
    expect(result.stdout).toContain("invalid accepted? false");
  });

  it("dayjs: сгенерированный пример форматирует и складывает даты", () => {
    const dir = tempProject();
    const report = installProject(dir, { mode: "integration", integrations: ["dayjs"] });
    expect(report.ok).toBe(true);
    linkNodeModules(dir);
    const result = runCli(dir, ["run", "kuza/integrations/dayjs/dates.kuza"]);
    expect(result.status, result.stderr || result.stdout).toBe(0);
    expect(result.stdout).toContain("start: 2024-01-15 09:30");
    expect(result.stdout).toContain("renewal: 2024-02-14");
    expect(result.stdout).toContain("weekday: Monday");
  });
});

describe("расширенные проверенные интеграции: реальные пакеты", () => {
  it("все 16 дополнительных примеров запускаются через CLI и дают ожидаемый вывод", () => {
    const dir = tempProject();
    const ids = [
      "lodash",
      "semver",
      "marked",
      "ms",
      "pluralize",
      "qs",
      "dotenv",
      "yaml",
      "uuid",
      "nanoid",
      "cookie",
      "jsonwebtoken",
      "minimatch",
      "picocolors",
      "validator",
      "slugify",
    ];
    const report = installProject(dir, { mode: "integration", integrations: ids });
    expect(report.ok).toBe(true);
    linkNodeModules(dir);
    const expected: Record<string, string[]> = {
      lodash: ["chunks: 1,2|3,4", "unique: 1,2,3", "camel: helloKuzaWorld"],
      semver: ["range ok: true", "range bad: false", "next minor: 1.3.0"],
      marked: ["html: <p><strong>hello</strong></p>", "inline: <em>kuza</em>"],
      ms: ["2000ms = 2s", "2m = 120000"],
      pluralize: ["cat -> cats", "mouse -> mice", "2 cats is plural: true"],
      qs: ["name=Ava tags=2", "encoded=page=2&sort=name"],
      dotenv: ["app=kuza port=3000"],
      yaml: ["name=Kuza items=2", "roundtrip=true:3000"],
      uuid: ["valid=true length=36"],
      nanoid: ["length=8"],
      cookie: ["a=1 b=two", "header=token=abc"],
      jsonwebtoken: ["subject=42"],
      minimatch: ["match=true", "miss=false"],
      picocolors: ["contains=true", "bold=true"],
      validator: ["email=true", "bad=false", "url=true"],
      slugify: ["slug=Hello-Kuza-World!"],
    };
    for (const item of VERIFIED_INTEGRATIONS.filter((entry) => ids.includes(entry.id))) {
      const file = (item.files as Array<{ path: string }>)[0]!;
      const result = runCli(dir, ["run", file.path]);
      expect(result.status, `${item.id}: ${result.stderr || result.stdout}`).toBe(0);
      for (const line of expected[item.id] ?? []) {
        expect(result.stdout, item.id).toContain(line);
      }
    }
  }, 60_000);

  it("все 14 интеграций с реальным вызовом API запускаются через CLI и дают ожидаемый вывод", () => {
    const dir = tempProject();
    const ids = [
      "ajv",
      "chalk",
      "moment",
      "cors",
      "helmet",
      "pino",
      "supertest",
      "undici",
      "better-sqlite3",
      "zustand",
      "ws",
      "glob",
      "vue",
      "json5",
    ];
    const report = installProject(dir, { mode: "integration", integrations: ids });
    expect(report.ok).toBe(true);
    linkNodeModules(dir);
    const expected: Record<string, string[]> = {
      ajv: ["valid: true", "invalid: false"],
      chalk: ["chalk: ok", "bold: b"],
      moment: ["date: 2024-02-14", "days: 2"],
      cors: ["cors: function"],
      helmet: ["helmet: function"],
      pino: ["pino level: silent"],
      supertest: ["status: 200"],
      undici: ["body: hello", "mime: application"],
      "better-sqlite3": ["sqlite total: 42"],
      zustand: ["state: 0"],
      ws: ["ws listening: true"],
      glob: ["found: 1"],
      vue: ["count: 2", "reactive: true"],
      json5: ["a: 1", "b: 2"],
    };
    for (const item of VERIFIED_INTEGRATIONS.filter((entry) => ids.includes(entry.id))) {
      const file = (item.files as Array<{ path: string }>)[0]!;
      const result = runCli(dir, ["run", file.path]);
      expect(result.status, `${item.id}: ${result.stderr || result.stdout}`).toBe(0);
      for (const line of expected[item.id] ?? []) {
        expect(result.stdout, item.id).toContain(line);
      }
    }
  }, 120_000);

  it("все 11 интеграций фреймворков, данных и парсинга запускаются через CLI", () => {
    const dir = tempProject();
    const ids = [
      "axios",
      "date-fns",
      "rxjs",
      "ramda",
      "koa",
      "hono",
      "fastify",
      "cheerio",
      "js-yaml",
      "debug",
      "lru-cache",
    ];
    const report = installProject(dir, { mode: "integration", integrations: ids });
    expect(report.ok).toBe(true);
    linkNodeModules(dir);
    const expected: Record<string, string[]> = {
      axios: ["uri: https://api.kuza.dev/users?page=2"],
      "date-fns": ["date: 2024-02-14"],
      rxjs: ["values: 3"],
      ramda: ["sum: 6", "uniq: 2"],
      koa: ["koa port: true"],
      hono: ["status: 200"],
      fastify: ["status: 200"],
      cheerio: ["items: 2"],
      "js-yaml": ["name: Kuza items: 2"],
      debug: ["debug namespace: kuza:test"],
      "lru-cache": ["a evicted: true", "c: 3"],
    };
    for (const item of VERIFIED_INTEGRATIONS.filter((entry) => ids.includes(entry.id))) {
      const file = (item.files as Array<{ path: string }>)[0]!;
      const result = runCli(dir, ["run", file.path]);
      expect(result.status, `${item.id}: ${result.stderr || result.stdout}`).toBe(0);
      for (const line of expected[item.id] ?? []) {
        expect(result.stdout, item.id).toContain(line);
      }
    }
  }, 120_000);
});

describe("реальные пакеты: react", () => {
  it("сгенерированная функция собирается --lib и рендерится React 19", () => {
    const dir = tempProject();
    const report = installProject(dir, { mode: "integration", integrations: ["react"] });
    expect(report.ok).toBe(true);
    linkNodeModules(dir);

    const built = runCli(dir, ["build", "kuza/integrations/react/pricing.kuza", "--lib"]);
    expect(built.status, built.stderr || built.stdout).toBe(0);
    expect(existsSync(join(dir, "kuza", "integrations", "react", "pricing.js"))).toBe(true);

    writeFileSync(
      join(dir, "render.mjs"),
      [
        'import React from "react";',
        'import { renderToStaticMarkup } from "react-dom/server";',
        'import { PricingBadge } from "./kuza/integrations/react/PricingBadge.mjs";',
        'console.log(renderToStaticMarkup(React.createElement(PricingBadge, { plan: "Pro", cents: 1900 })));',
        "",
      ].join("\n"),
      "utf8",
    );
    const rendered = spawnSync(process.execPath, ["render.mjs"], {
      cwd: dir,
      encoding: "utf8",
      timeout: 30_000,
    });
    expect(rendered.status, rendered.stderr || rendered.stdout).toBe(0);
    expect(rendered.stdout).toContain('<span class="kuza-price">Pro - $19.00 / month</span>');
  });
});

describe("реальные пакеты: express", () => {
  it("сервер отдаёт API Kuza-функций, 404 JSON и статику dist/", async () => {
    const dir = tempProject();
    const report = installProject(dir, { mode: "integration", integrations: ["express"] });
    expect(report.ok).toBe(true);
    linkNodeModules(dir);

    const built = runCli(dir, ["build", "kuza/integrations/express/pricing.kuza", "--lib"]);
    expect(built.status, built.stderr || built.stdout).toBe(0);
    expect(existsSync(join(dir, "kuza", "integrations", "express", "pricing.js"))).toBe(true);

    mkdirSync(join(dir, "dist"), { recursive: true });
    writeFileSync(join(dir, "dist", "index.html"), "hello-static", "utf8");

    const port = await freePort();
    let logs = "";
    const child = spawn(process.execPath, ["kuza/integrations/express/server.mjs"], {
      cwd: dir,
      env: { ...process.env, PORT: String(port) },
      stdio: ["ignore", "pipe", "pipe"],
    });
    children.push(child);
    child.stdout?.on("data", (chunk) => (logs += String(chunk)));
    child.stderr?.on("data", (chunk) => (logs += String(chunk)));
    await waitForUrl(`http://127.0.0.1:${port}/api/price/1900`, () => logs);

    const price = await fetch(`http://127.0.0.1:${port}/api/price/1900`);
    expect(price.status).toBe(200);
    expect(await price.json()).toEqual({ cents: 1900, label: "$19.00" });

    const invalid = await fetch(`http://127.0.0.1:${port}/api/price/abc`);
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ error: "invalid cents" });

    const missing = await fetch(`http://127.0.0.1:${port}/missing`);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: "not found" });

    const page = await fetch(`http://127.0.0.1:${port}/`);
    expect(page.status).toBe(200);
    expect(await page.text()).toBe("hello-static");

    child.kill();
    await stopChild(child);
  }, 20_000);
});
