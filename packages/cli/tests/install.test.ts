import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { detectProject } from "../dist/detect.js";
import { installProject, uninstallProject } from "../dist/scaffold.js";

const CLI = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const POSTINSTALL = fileURLToPath(new URL("../scripts/postinstall.mjs", import.meta.url));
const tempDirs: string[] = [];

function tempProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "kuza-install-"));
  tempDirs.push(dir);
  return dir;
}

function writeJson(dir: string, name: string, value: unknown): void {
  writeFileSync(join(dir, name), JSON.stringify(value, null, 2) + "\n", "utf8");
}

function runCli(cwd: string, args: string[], env: NodeJS.ProcessEnv = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    timeout: 30_000,
    env: { ...process.env, NO_COLOR: "1", ...env },
  });
}

function runPostinstall(cwd: string, env: NodeJS.ProcessEnv = {}) {
  return spawnSync(process.execPath, [POSTINSTALL], {
    cwd,
    encoding: "utf8",
    timeout: 30_000,
    env: { ...process.env, NO_COLOR: "1", INIT_CWD: cwd, ...env },
  });
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* Windows может недолго держать файл */
    }
  }
});

describe("detectProject: реальные признаки проекта", () => {
  it("пустой каталог — empty", () => {
    const dir = tempProject();
    expect(detectProject(dir).kind).toBe("empty");
  });

  it(".git и README сами по себе не делают проект существующим", () => {
    const dir = tempProject();
    mkdirSync(join(dir, ".git"));
    writeFileSync(join(dir, ".git", "config"), "[core]\n");
    writeFileSync(join(dir, "README.md"), "# hello\n");
    writeFileSync(join(dir, "LICENSE"), "MIT\n");
    const detection = detectProject(dir);
    expect(detection.kind).toBe("empty");
    expect(detection.ignoredFiles.join(" ")).toMatch(/README\.md/);
    expect(detection.ignoredFiles.join(" ")).toMatch(/LICENSE/);
  });

  it("package.json только с kuza-lang — ещё не проект", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", { dependencies: { "kuza-lang": "^0.5.8" } });
    const detection = detectProject(dir);
    expect(detection.kind).toBe("empty");
    expect(detection.existingKuza).toBe(false);
  });

  it("React-проект определяется как existing", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", {
      name: "web",
      scripts: { dev: "vite" },
      dependencies: { react: "^19.0.0", "react-dom": "^19.0.0" },
    });
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "index.html"), "<div id=root></div>");
    const detection = detectProject(dir);
    expect(detection.kind).toBe("existing");
    expect(detection.frameworks).toContain("react");
    expect(detection.languages).toContain("javascript");
  });

  it.each([
    ["Vue", { vue: "^3.0.0" }, {}, "vue"],
    ["Angular", { "@angular/core": "^19.0.0" }, { "angular.json": "{}" }, "angular"],
    ["Next.js", { next: "^15.0.0" }, { "next.config.mjs": "export default {};\n" }, "nextjs"],
    ["Express", { express: "^5.0.0" }, {}, "express"],
    ["React Native", { "react-native": "^0.76.0" }, {}, "react-native"],
  ])("фреймворк %s", (_label, dependencies, files, framework) => {
    const dir = tempProject();
    writeJson(dir, "package.json", { name: "app", dependencies });
    for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
    const detection = detectProject(dir);
    expect(detection.kind).toBe("existing");
    expect(detection.frameworks).toContain(framework);
  });

  it.each([
    ["Python", { "requirements.txt": "fastapi\n" }, "main.py", "python"],
    ["C#", { "App.csproj": "<Project />\n" }, "Program.cs", "csharp"],
    ["Go", { "go.mod": "module app\n" }, "main.go", "go"],
    ["Rust", { "Cargo.toml": "[package]\n" }, "main.rs", "rust"],
    ["Flutter", { "pubspec.yaml": "name: app\n" }, "main.dart", "dart"],
  ])("язык %s", (_label, files, source, language) => {
    const dir = tempProject();
    for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
    writeFileSync(join(dir, source), "\n");
    const detection = detectProject(dir);
    expect(detection.kind).toBe("existing");
    expect(detection.languages).toContain(language);
  });

  it("корень monorepo определяется и не считается обычным проектом", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", {
      name: "mono",
      private: true,
      workspaces: ["packages/*"],
    });
    writeFileSync(join(dir, "pnpm-workspace.yaml"), "packages:\n  - 'packages/*'\n");
    const detection = detectProject(dir);
    expect(detection.kind).toBe("monorepo");
    expect(detection.isWorkspaceRoot).toBe(true);
    expect(detection.workspacePatterns).toContain("packages/*");
  });

  it("пакет внутри workspace разрешён и видит корень", () => {
    const root = tempProject();
    writeJson(root, "package.json", { name: "mono", private: true, workspaces: ["packages/*"] });
    const pkg = join(root, "packages", "web");
    mkdirSync(pkg, { recursive: true });
    writeJson(pkg, "package.json", { name: "web", dependencies: { react: "^19.0.0" } });
    const detection = detectProject(pkg);
    expect(detection.isWorkspaceRoot).toBe(false);
    expect(detection.isWorkspacePackage).toBe(true);
    expect(detection.workspaceRoot).toBe(root);
  });

  it("существующий Kuza-проект определяется по .kuza-файлу", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "main.kuza"), 'log >> "mine";\n');
    writeJson(dir, "package.json", { dependencies: { "kuza-lang": "^0.5.8" } });
    const detection = detectProject(dir);
    expect(detection.kind).toBe("kuza");
    expect(detection.kuzaMarkers).toContain("main.kuza");
  });
});

describe("installProject: режимы и безопасность", () => {
  it("standard в пустом каталоге создаёт полный стартовый опыт", () => {
    const dir = tempProject();
    const report = installProject(dir, { mode: "standard" });
    expect(report.ok).toBe(true);
    expect(report.mode).toBe("standard");
    for (const file of [
      "index.html",
      "main.kuza",
      "START.md",
      "AGENTS.md",
      ".env.example",
      "README.md",
      ".gitignore",
      "public/docs.html",
      "public/favicon.svg",
      "public/styles.css",
      "package.json",
    ]) {
      expect(existsSync(join(dir, file))).toBe(true);
    }
    expect(report.dependenciesAdded["kuza-lang"]).toMatch(/^\^0\.5\./);
    expect(report.scriptsAdded).toMatchObject({
      dev: "kuza dev",
      start: "kuza dev",
      build: "kuza build",
      check: "kuza check",
    });
  });

  it("minimal в пустом каталоге добавляет только package.json и зависимость", () => {
    const dir = tempProject();
    const report = installProject(dir, { mode: "minimal" });
    expect(report.ok).toBe(true);
    expect(existsSync(join(dir, "index.html"))).toBe(false);
    expect(existsSync(join(dir, "main.kuza"))).toBe(false);
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    expect(pkg.dependencies["kuza-lang"]).toMatch(/^\^0\.5\./);
    expect(pkg.scripts).toBeUndefined();
  });

  it("script создаёт консольный main.kuza и скрипты", () => {
    const dir = tempProject();
    const report = installProject(dir, { mode: "script" });
    expect(report.ok).toBe(true);
    expect(existsSync(join(dir, "index.html"))).toBe(false);
    expect(readFileSync(join(dir, "main.kuza"), "utf8")).toContain("Hello, {name}!");
    expect(report.scriptsAdded.build).toBe("kuza build");
  });

  it("standard в существующем проекте добавляет только зависимость", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", {
      name: "web",
      scripts: { dev: "vite" },
      dependencies: { react: "^19.0.0" },
    });
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "index.html"), "<div id=root></div>");
    const report = installProject(dir, { mode: "standard" });
    expect(report.ok).toBe(true);
    expect(report.created).toEqual([]);
    expect(existsSync(join(dir, "main.kuza"))).toBe(false);
    expect(existsSync(join(dir, "START.md"))).toBe(false);
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    expect(pkg.dependencies.react).toBe("^19.0.0");
    expect(pkg.dependencies["kuza-lang"]).toMatch(/^\^0\.5\./);
    expect(pkg.scripts.dev).toBe("vite");
  });

  it("существующий Kuza-проект не перезаписывается", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "main.kuza"), 'log >> "mine";\n');
    writeFileSync(join(dir, "AGENTS.md"), "my rules\n");
    writeJson(dir, "package.json", {
      name: "mine",
      dependencies: { "kuza-lang": "^0.5.8" },
      scripts: { dev: "kuza dev" },
    });
    const before = readFileSync(join(dir, "main.kuza"), "utf8");
    const report = installProject(dir, { mode: "standard" });
    expect(report.ok).toBe(true);
    expect(report.created).toEqual([]);
    expect(report.updated).toEqual([]);
    expect(readFileSync(join(dir, "main.kuza"), "utf8")).toBe(before);
    expect(readFileSync(join(dir, "AGENTS.md"), "utf8")).toBe("my rules\n");
  });

  it("full в Kuza-проекте досоздаёт недостающее, но сохраняет существующее", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "main.kuza"), 'log >> "mine";\n');
    writeJson(dir, "package.json", { dependencies: { "kuza-lang": "^0.5.8" } });
    const report = installProject(dir, { mode: "full" });
    expect(report.ok).toBe(true);
    expect(readFileSync(join(dir, "main.kuza"), "utf8")).toBe('log >> "mine";\n');
    expect(existsSync(join(dir, "index.html"))).toBe(true);
    expect(report.skipped).toContain("main.kuza");
  });

  it("корень monorepo не трогается без --allow-root", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", { name: "mono", private: true, workspaces: ["packages/*"] });
    const report = installProject(dir, { mode: "standard" });
    expect(report.ok).toBe(false);
    expect(report.message).toMatch(/monorepo/i);
    expect(existsSync(join(dir, "index.html"))).toBe(false);
    expect(readdirSync(dir).sort()).toEqual(["package.json"]);
  });

  it("--allow-root разрешает установку в корень явно", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", { name: "mono", private: true, workspaces: ["packages/*"] });
    const report = installProject(dir, { mode: "minimal", allowRoot: true });
    expect(report.ok).toBe(true);
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    expect(pkg.dependencies["kuza-lang"]).toBeTruthy();
  });

  it("custom создаёт выбранные модули и уважает --without", () => {
    const dir = tempProject();
    const report = installProject(dir, {
      mode: "custom",
      with: ["page", "env"],
      without: ["env"],
    });
    expect(report.ok).toBe(true);
    expect(existsSync(join(dir, "index.html"))).toBe(true);
    expect(existsSync(join(dir, ".env.example"))).toBe(false);
  });

  it("custom без --with и page+script вместе отклоняются", () => {
    const dir = tempProject();
    expect(installProject(dir, { mode: "custom" }).ok).toBe(false);
    const conflict = installProject(dir, { mode: "custom", with: ["page", "script"] });
    expect(conflict.ok).toBe(false);
    expect(conflict.message).toMatch(/page and script/i);
  });

  it("неизвестный режим и неизвестный модуль дают понятную ошибку", () => {
    const dir = tempProject();
    expect(installProject(dir, { mode: "weird" }).ok).toBe(false);
    const report = installProject(dir, { mode: "custom", with: ["nope"] });
    expect(report.ok).toBe(false);
    expect(report.message).toMatch(/Unknown module/);
  });

  it("integration без интеграции отклоняется", () => {
    const dir = tempProject();
    const report = installProject(dir, { mode: "integration" });
    expect(report.ok).toBe(false);
    expect(report.message).toMatch(/requires --integration/i);
  });

  it("--dry-run ничего не пишет, но показывает план", () => {
    const dir = tempProject();
    const report = installProject(dir, { mode: "standard", dryRun: true });
    expect(report.ok).toBe(true);
    expect(report.created).toContain("index.html");
    expect(readdirSync(dir)).toEqual([]);
  });

  it("--force перезаписывает существующий файл, без него — сохраняет", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "README.md"), "custom readme\n");
    const kept = installProject(dir, { mode: "standard" });
    expect(kept.ok).toBe(true);
    expect(kept.skipped).toContain("README.md");
    expect(readFileSync(join(dir, "README.md"), "utf8")).toBe("custom readme\n");

    const forcedDir = tempProject();
    writeFileSync(join(forcedDir, "README.md"), "custom readme\n");
    const forced = installProject(forcedDir, { mode: "standard", force: true });
    expect(forced.ok).toBe(true);
    expect(forced.overwritten).toContain("README.md");
    expect(readFileSync(join(forcedDir, "README.md"), "utf8")).toContain("# ");
  });

  it("битый package.json сохраняется и не ломает установку", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "package.json"), "{ broken json", "utf8");
    const report = installProject(dir, { mode: "standard" });
    expect(report.ok).toBe(true);
    expect(report.warnings.join(" ")).toMatch(/not valid JSON/);
    expect(readFileSync(join(dir, "package.json"), "utf8")).toBe("{ broken json");
    expect(existsSync(join(dir, "index.html"))).toBe(true);
  });

  it("свежий package.json только с kuza-lang дополняется, а не считается проектом", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", { dependencies: { "kuza-lang": "^0.5.8" } });
    const report = installProject(dir, { mode: "standard" });
    expect(report.ok).toBe(true);
    expect(existsSync(join(dir, "main.kuza"))).toBe(true);
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    expect(Object.keys(pkg.dependencies)).toEqual(["kuza-lang"]);
    expect(pkg.scripts.dev).toBe("kuza dev");
  });
});

describe("uninstallProject: безопасное удаление", () => {
  it("убирает kuza-lang из dependencies и оставляет файлы", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "main.kuza"), 'log >> "mine";\n');
    writeJson(dir, "package.json", {
      dependencies: { "kuza-lang": "^0.5.8", zod: "^4.0.0" },
    });
    const report = uninstallProject(dir);
    expect(report.ok).toBe(true);
    expect(report.removedDependency).toBe("kuza-lang");
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    expect(pkg.dependencies).toEqual({ zod: "^4.0.0" });
    expect(existsSync(join(dir, "main.kuza"))).toBe(true);
  });

  it("dry-run не меняет package.json", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", { dependencies: { "kuza-lang": "^0.5.8" } });
    const before = readFileSync(join(dir, "package.json"), "utf8");
    const report = uninstallProject(dir, { dryRun: true });
    expect(report.ok).toBe(true);
    expect(report.dryRun).toBe(true);
    expect(readFileSync(join(dir, "package.json"), "utf8")).toBe(before);
  });

  it("без kuza-lang сообщает, что удалять нечего", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", { dependencies: { react: "^19.0.0" } });
    const report = uninstallProject(dir);
    expect(report.ok).toBe(true);
    expect(report.removedDependency).toBeUndefined();
    expect(report.message).toMatch(/nothing to remove/i);
  });
});

describe("postinstall: сценарии окружения", () => {
  it("в пустом каталоге создаёт стартовый проект", () => {
    const dir = tempProject();
    const result = runPostinstall(dir);
    expect(result.status).toBe(0);
    expect(existsSync(join(dir, "main.kuza"))).toBe(true);
    expect(existsSync(join(dir, "index.html"))).toBe(true);
  });

  it("KUZA_NO_POSTINSTALL=1 полностью отключает установку", () => {
    const dir = tempProject();
    const result = runPostinstall(dir, { KUZA_NO_POSTINSTALL: "1" });
    expect(result.status).toBe(0);
    expect(readdirSync(dir)).toEqual([]);
  });

  it("KUZA_INSTALL_MODE=minimal не создаёт landing", () => {
    const dir = tempProject();
    const result = runPostinstall(dir, { KUZA_INSTALL_MODE: "minimal" });
    expect(result.status).toBe(0);
    expect(existsSync(join(dir, "index.html"))).toBe(false);
    expect(existsSync(join(dir, "package.json"))).toBe(true);
  });

  it("в существующем проекте не создаёт landing и добавляет зависимость", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", {
      name: "web",
      dependencies: { react: "^19.0.0" },
    });
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "index.html"), "<div id=root></div>");
    const result = runPostinstall(dir);
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/existing project detected/i);
    expect(existsSync(join(dir, "main.kuza"))).toBe(false);
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    expect(pkg.dependencies["kuza-lang"]).toBeTruthy();
  });

  it("в корне monorepo молчит и ничего не пишет", () => {
    const dir = tempProject();
    writeJson(dir, "package.json", { name: "mono", private: true, workspaces: ["packages/*"] });
    const result = runPostinstall(dir);
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/monorepo/i);
    expect(readdirSync(dir).sort()).toEqual(["package.json"]);
  });

  it("существующий Kuza-проект не меняется", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "main.kuza"), 'log >> "mine";\n');
    writeJson(dir, "package.json", { dependencies: { "kuza-lang": "^0.5.8" } });
    const before = readFileSync(join(dir, "package.json"), "utf8");
    const result = runPostinstall(dir);
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/existing Kuza project/i);
    expect(readFileSync(join(dir, "package.json"), "utf8")).toBe(before);
  });
});

describe("CLI: --json и новые команды", () => {
  it("kuza new --json печатает отчёт установки", () => {
    const dir = tempProject();
    const result = runCli(dir, ["new", "app", "--mode", "minimal", "--json"]);
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout);
    expect(report.ok).toBe(true);
    expect(report.mode).toBe("minimal");
    expect(report.detection.kind).toBe("empty");
    expect(report.dependenciesAdded["kuza-lang"]).toMatch(/^\^0\.5\./);
  });

  it("kuza integrations --json отдаёт verified и roadmap", () => {
    const dir = tempProject();
    const result = runCli(dir, ["integrations", "--json"]);
    expect(result.status).toBe(0);
    const data = JSON.parse(result.stdout);
    expect(data.verified.map((item: { id: string }) => item.id)).toEqual(
      expect.arrayContaining(["zod", "dayjs", "react", "express"]),
    );
    expect(data.roadmap.length).toBeGreaterThan(30);
    for (const item of data.verified) expect(item.status).toBe("verified");
  });

  it("kuza integrate zod --json добавляет зависимость, kuza remove --json убирает её", () => {
    const dir = tempProject();
    const integrated = runCli(dir, ["integrate", "zod", "--json"]);
    expect(integrated.status).toBe(0);
    const report = JSON.parse(integrated.stdout);
    expect(report.ok).toBe(true);
    expect(existsSync(join(dir, "kuza", "integrations", "zod", "schema.kuza"))).toBe(true);
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    expect(pkg.dependencies.zod).toBeTruthy();

    const removed = runCli(dir, ["remove", "--json"]);
    expect(removed.status).toBe(0);
    const removal = JSON.parse(removed.stdout);
    expect(removal.removedDependency).toBe("kuza-lang");
    expect(existsSync(join(dir, "kuza", "integrations", "zod", "schema.kuza"))).toBe(true);
  });
});
