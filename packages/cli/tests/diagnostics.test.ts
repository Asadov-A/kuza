import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { installProject } from "../dist/scaffold.js";

const CLI = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const ROOT_MODULES = join(ROOT, "node_modules");
const tempDirs: string[] = [];

function tempProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "kuza-diagnostics-"));
  tempDirs.push(dir);
  return dir;
}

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

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    try {
      const link = join(dir, "node_modules");
      if (existsSync(link)) rmSync(link, { recursive: true, force: true });
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* Windows может держать junction недолго */
    }
  }
});

describe("kuza integrations: поиск и фильтры", () => {
  it("--search находит интеграции по имени пакета и отдаёт установленную версию", () => {
    const dir = tempProject();
    linkNodeModules(dir);
    const result = runCli(dir, ["integrations", "--search", "lodash", "--json"]);
    expect(result.status).toBe(0);
    const data = JSON.parse(result.stdout) as {
      count: number;
      items: Array<{ id: string; packageName: string; installedVersion: string | null }>;
    };
    expect(data.count).toBe(1);
    expect(data.items[0]).toMatchObject({ id: "lodash", packageName: "lodash" });
    expect(data.items[0]?.installedVersion).toBe("4.18.1");
  });

  it("фильтры status/category и --installed работают вместе", () => {
    const dir = tempProject();
    linkNodeModules(dir);
    const verified = runCli(dir, ["integrations", "--status", "verified", "--category", "data", "--json"]);
    const data = JSON.parse(verified.stdout) as { items: Array<{ id: string; category: string }> };
    expect(data.items.map((item) => item.id).sort()).toEqual(["cookie", "qs", "rxjs"]);
    const installed = runCli(dir, ["integrations", "--installed", "--json"]);
    const installedData = JSON.parse(installed.stdout) as { items: Array<{ installedVersion: string | null }> };
    expect(installedData.items.length).toBeGreaterThan(0);
    expect(installedData.items.every((item) => item.installedVersion !== null)).toBe(true);
  });
});

describe("kuza inspect: версии и рекомендации", () => {
  it("inspect <id> --json показывает объявленную и установленную версии", () => {
    const dir = tempProject();
    installProject(dir, { mode: "integration", integrations: ["zod"] });
    linkNodeModules(dir);
    const result = runCli(dir, ["inspect", "zod", "--json"]);
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout) as {
      integration: { id: string; status: string; testedWith: string };
      declaredRange: string;
      installedVersion: string;
      packageStatus: string;
      issues: string[];
      recommendations: string[];
    };
    expect(report.integration).toMatchObject({ id: "zod", status: "verified" });
    expect(report.declaredRange).toBe("^4.0.0");
    expect(report.installedVersion).toBe(report.integration.testedWith);
    expect(report.packageStatus).toBe("ok");
    expect(report.issues).toEqual([]);
  });

  it("inspect без id проверяет зависимости проекта", () => {
    const dir = tempProject();
    installProject(dir, { mode: "integration", integrations: ["zod"] });
    linkNodeModules(dir);
    const result = runCli(dir, ["inspect", "--json"]);
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout) as {
      integrations: Array<{ id: string; status: string }>;
      dependencies: Array<{ packageName: string; issues: string[] }>;
      runtime: { node: boolean };
    };
    expect(report.integrations).toContainEqual(expect.objectContaining({ id: "zod", status: "ok" }));
    expect(report.runtime.node).toBe(true);
  });

  it("integrate --check ничего не записывает и сообщает о статусе", () => {
    const dir = tempProject();
    const result = runCli(dir, ["integrate", "lodash", "--check", "--json"]);
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout) as { integration: { id: string }; installedVersion: null };
    expect(report.integration.id).toBe("lodash");
    expect(report.installedVersion).toBeNull();
    expect(existsSync(join(dir, "package.json"))).toBe(false);
  });

  it("inspect помечает версию как not-installed, когда package.json объявляет зависимость, но пакета нет", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "package.json"), JSON.stringify({ dependencies: { zod: "^4.0.0" } }), "utf8");
    const result = runCli(dir, ["inspect", "zod", "--json"]);
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout) as {
      installedVersion: null;
      packageStatus: string;
      issues: string[];
    };
    expect(report.installedVersion).toBeNull();
    expect(report.packageStatus).toBe("not-installed");
    expect(report.issues.join("\n")).toContain("zod");
  });

  it("inspect помечает version-mismatch, когда установлена версия вне проверенного диапазона", () => {
    const dir = tempProject();
    mkdirSync(join(dir, "node_modules", "zod"), { recursive: true });
    writeFileSync(
      join(dir, "node_modules", "zod", "package.json"),
      JSON.stringify({ name: "zod", version: "9.9.9" }),
      "utf8",
    );
    const result = runCli(dir, ["inspect", "zod", "--json"]);
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout) as {
      installedVersion: string;
      packageStatus: string;
      issues: string[];
    };
    expect(report.installedVersion).toBe("9.9.9");
    expect(report.packageStatus).toBe("version-mismatch");
    expect(report.issues.join("\n")).toContain("9.9.9");
  });
});

describe("kuza types: генерация и анализ .d.ts", () => {
  it("генерирует .d.ts рядом с .kuza-файлом", () => {
    const dir = tempProject();
    writeFileSync(
      join(dir, "lib.kuza"),
      ["func add<a, b> >> [ return a + b; ];", "async func load<id> >> [ wait >> 1; return \"x\" + id; ];"].join("\n"),
      "utf8",
    );
    const result = runCli(dir, ["types", "lib.kuza", "--json"]);
    expect(result.status, result.stderr).toBe(0);
    const data = JSON.parse(result.stdout) as { file: string; declarations: Array<{ name: string; async: boolean }> };
    expect(data.file).toBe("lib.d.ts");
    const dts = readFileSync(join(dir, "lib.d.ts"), "utf8");
    expect(dts).toContain("export declare function add(a: any, b: any): any;");
    expect(dts).toContain("export declare function load(id: any): Promise<string>;");
    expect(data.declarations.find((item) => item.name === "load")?.async).toBe(true);
  });

  it("types --out кладёт объявления в указанный каталог", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "app.kuza"), 'view Home<> >> [ log >> "hi"; ];', "utf8");
    const result = runCli(dir, ["types", "app.kuza", "--out", "types"]);
    expect(result.status, result.stderr).toBe(0);
    expect(existsSync(join(dir, "types", "app.d.ts"))).toBe(true);
  });

  it("types --package читает реальный .d.ts установленного пакета", () => {
    const dir = tempProject();
    linkNodeModules(dir);
    const result = runCli(dir, ["types", "--package", "zod", "--json"]);
    expect(result.status, result.stderr).toBe(0);
    const data = JSON.parse(result.stdout) as {
      diagnosis: { typesAvailable: boolean; entry: { target: string } };
      summary: { exports: Array<{ name: string }>; features: { generics: boolean } };
    };
    expect(data.diagnosis.typesAvailable).toBe(true);
    expect(data.diagnosis.entry.target).toMatch(/\.d\.(ts|cts|mts)$/);
    expect(data.summary.exports.length).toBeGreaterThan(0);
  });

  it("types --package без установленного пакета завершается ошибкой", () => {
    const dir = tempProject();
    const result = runCli(dir, ["types", "--package", "definitely-not-installed"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("not installed");
  });
});

describe("kuza adapters: Adapter SDK без изменения core", () => {
  const validAdapter = {
    apiVersion: 1,
    id: "demo-adapter",
    name: "Demo Adapter",
    version: "1.0.0",
    package: { name: "demo-adapter", range: "^1.0.0", testedWith: "1.0.0" },
    compatibility: { level: "official-adapter", kuza: "^6.0.0" },
    files: [{ path: "kuza/demo.txt", content: "hello from adapter\n" }],
    docs: "docs/demo.md",
  };

  it("находит JSON-адаптер, проверяет совместимость и применяет файлы без перезаписи", () => {
    const dir = tempProject();
    mkdirSync(join(dir, "adapters"), { recursive: true });
    writeFileSync(join(dir, "adapters", "demo.adapter.json"), JSON.stringify(validAdapter, null, 2), "utf8");

    const discovered = runCli(dir, ["adapters", "--json"]);
    expect(discovered.status, discovered.stderr).toBe(0);
    const data = JSON.parse(discovered.stdout) as {
      count: number;
      adapters: Array<{ valid: boolean; adapter: { id: string }; compatibility: { compatible: boolean } }>;
    };
    expect(data.count).toBe(1);
    expect(data.adapters[0]).toMatchObject({ valid: true, adapter: { id: "demo-adapter" } });
    expect(data.adapters[0]?.compatibility.compatible).toBe(true);

    const applied = runCli(dir, ["adapters", "--apply", "demo-adapter", "--json"]);
    expect(applied.status, applied.stderr).toBe(0);
    expect(readFileSync(join(dir, "kuza", "demo.txt"), "utf8")).toBe("hello from adapter\n");

    writeFileSync(join(dir, "kuza", "demo.txt"), "user content\n", "utf8");
    const again = runCli(dir, ["adapters", "--apply", "demo-adapter", "--json"]);
    const appliedAgain = JSON.parse(again.stdout) as { adapters: Array<{ skipped: string[] }> };
    expect(appliedAgain.adapters[0]?.skipped).toContain("kuza/demo.txt");
    expect(readFileSync(join(dir, "kuza", "demo.txt"), "utf8")).toBe("user content\n");
  });

  it("сообщает о несовместимом и невалидном адаптере", () => {
    const dir = tempProject();
    writeFileSync(
      join(dir, "kuza.adapters.json"),
      JSON.stringify(
        {
          adapters: [
            { ...validAdapter, id: "future-adapter", compatibility: { level: "official-adapter", kuza: "^9.0.0" } },
            { ...validAdapter, id: "Bad Id", version: "1" },
          ],
        },
        null,
        2,
      ),
      "utf8",
    );
    const result = runCli(dir, ["adapters", "--json"]);
    expect(result.status).toBe(0);
    const data = JSON.parse(result.stdout) as {
      adapters: Array<{ valid: boolean; adapter?: { id: string }; compatibility?: { compatible: boolean } }>;
    };
    expect(data.adapters).toHaveLength(2);
    expect(data.adapters[0]?.compatibility?.compatible).toBe(false);
    expect(data.adapters[1]?.valid).toBe(false);
    const apply = runCli(dir, ["adapters", "--apply", "future-adapter"]);
    expect(apply.status).toBe(1);
  });

  it("находит ESM-адаптер из KUZA_ADAPTERS и поддерживает dry-run", () => {
    const dir = tempProject();
    const external = tempProject();
    writeFileSync(
      join(external, "adapter.mjs"),
      `export default ${JSON.stringify(validAdapter)};\n`,
      "utf8",
    );
    const result = runCli(dir, ["adapters", "--apply", "demo-adapter", "--dry-run", "--json"], {
      KUZA_ADAPTERS: join(external, "adapter.mjs"),
    });
    expect(result.status, result.stderr).toBe(0);
    const data = JSON.parse(result.stdout) as { adapters: Array<{ created: string[]; dryRun: boolean }> };
    expect(data.adapters[0]?.dryRun).toBe(true);
    expect(data.adapters[0]?.created).toEqual(["kuza/demo.txt"]);
    expect(existsSync(join(dir, "kuza", "demo.txt"))).toBe(false);
  });

  it("диагностирует отсутствующую зависимость и конфликт id", () => {
    const dir = tempProject();
    mkdirSync(join(dir, "adapters"), { recursive: true });
    const missing = {
      ...validAdapter,
      id: "shared-adapter",
      package: { name: "definitely-missing-adapter-package", range: "^1.0.0" },
    };
    writeFileSync(join(dir, "adapters", "a.adapter.json"), JSON.stringify(missing), "utf8");
    writeFileSync(
      join(dir, "adapters", "b.adapter.json"),
      JSON.stringify({ ...validAdapter, id: "shared-adapter", files: [{ path: "kuza/other.txt", content: "x" }] }),
      "utf8",
    );
    const result = runCli(dir, ["adapters", "--json"]);
    expect(result.status, result.stderr).toBe(0);
    const data = JSON.parse(result.stdout) as {
      lifecycle: string[];
      adapters: Array<{ dependencyIssues: Array<{ message: string }>; conflicts: string[] }>;
    };
    expect(data.lifecycle).toEqual([
      "discover",
      "validate",
      "compatibility",
      "dependencies",
      "conflicts",
      "apply-files",
      "setup-hook",
    ]);
    expect(data.adapters[0]?.dependencyIssues.map((issue) => issue.message).join(" ")).toContain(
      "definitely-missing-adapter-package",
    );
    expect(data.adapters[1]?.conflicts.join(" ")).toContain('id "shared-adapter"');
  });

  it("находит конфликт одинаковых файлов с разным содержимым", () => {
    const dir = tempProject();
    writeFileSync(
      join(dir, "kuza.adapters.json"),
      JSON.stringify({
        adapters: [
          { ...validAdapter, id: "writer-a", files: [{ path: "kuza/shared.txt", content: "a" }] },
          { ...validAdapter, id: "writer-b", files: [{ path: "kuza/shared.txt", content: "b" }] },
        ],
      }),
      "utf8",
    );
    const result = runCli(dir, ["adapters", "--json"]);
    const data = JSON.parse(result.stdout) as { adapters: Array<{ conflicts: string[] }> };
    expect(data.adapters[0]?.conflicts.join(" ")).toContain('file "kuza/shared.txt"');
    expect(data.adapters[1]?.conflicts.join(" ")).toContain('file "kuza/shared.txt"');
    const apply = runCli(dir, ["adapters", "--apply", "writer-a"]);
    expect(apply.status).toBe(1);
  });

  it("обнаруживает адаптеры из явно указанного npm-пакета и glob-шаблона", () => {
    const dir = tempProject();
    const packageDir = join(dir, "node_modules", "local-adapter-pkg");
    mkdirSync(packageDir, { recursive: true });
    writeFileSync(
      join(packageDir, "package.json"),
      JSON.stringify({ name: "local-adapter-pkg", kuza: { adapters: ["adapter.json"] } }),
      "utf8",
    );
    writeFileSync(
      join(packageDir, "adapter.json"),
      JSON.stringify({ ...validAdapter, id: "from-package", files: [{ path: "kuza/from-package.txt", content: "p" }] }),
      "utf8",
    );
    mkdirSync(join(dir, "adapters"), { recursive: true });
    writeFileSync(
      join(dir, "adapters", "globbed.adapter.json"),
      JSON.stringify({ ...validAdapter, id: "from-glob", files: [{ path: "kuza/from-glob.txt", content: "g" }] }),
      "utf8",
    );
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ kuza: { adapters: ["local-adapter-pkg", "adapters/*.adapter.json"] } }),
      "utf8",
    );
    const result = runCli(dir, ["adapters", "--json"]);
    expect(result.status, result.stderr).toBe(0);
    const data = JSON.parse(result.stdout) as { adapters: Array<{ adapter?: { id: string } }> };
    expect(data.adapters.map((entry) => entry.adapter?.id).sort()).toEqual(["from-glob", "from-package"]);
  });
});
