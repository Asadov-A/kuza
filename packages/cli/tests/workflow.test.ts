import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it } from "vitest";
import { COMMANDS, CATEGORIES, KEYWORDS, STRUCTURES, VERSION } from "kuza-core";
import { docsHtml } from "../dist/docs-html.js";
import {
  allIntegrations,
  verifiedIntegrations,
} from "../dist/integrations/index.js";
import {
  CUSTOM_MODULES,
  INSTALL_MODES,
  PROJECT_TARGETS,
  TARGETS,
  normalizeMode,
  normalizeTarget,
  planBaseFiles,
  planScripts,
  resolveInstallConfig,
  targetLines,
  templateNamesForModules,
} from "../dist/project-plan.js";

const CLI = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const TEMPLATES = join(ROOT, "packages", "cli", "templates");
const tempDirs: string[] = [];

const AI_ENV_KEYS = [
  "KUZA_AI_KEY",
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "KUZA_AI_PROVIDER",
  "KUZA_AI_MODEL",
  "KUZA_AI_BASE_URL",
  "KUZA_AI_ROUTE",
  "KUZA_AI_MODE",
  "KUZA_AI_MODEL_SIMPLE",
  "KUZA_AI_MODEL_COMPLEX",
  "KUZA_AI_FALLBACK_MODEL",
];

function tempProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "kuza-workflow-"));
  tempDirs.push(dir);
  return dir;
}

function cleanAiEnv(extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of AI_ENV_KEYS) delete env[key];
  return { ...env, NO_COLOR: "1", ...extra };
}

function runCli(
  cwd: string,
  args: string[],
  options: { env?: NodeJS.ProcessEnv; input?: string } = {},
) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    timeout: 60_000,
    input: options.input,
    env: cleanAiEnv(options.env),
  });
}

function readJson<T = Record<string, unknown>>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

function walkFiles(dir: string, skip: Set<string>, extension?: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, skip, extension));
    else if (!extension || entry.name.endsWith(extension)) out.push(full);
  }
  return out;
}

const CYRILLIC_OR_REPLACEMENT = /[\u0400-\u04FF\uFFFD]/;

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* Windows may keep a handle briefly */
    }
  }
});

describe("shared project planner", () => {
  it("defines all targets with valid modules and verified recommendations", () => {
    expect([...PROJECT_TARGETS]).toEqual(["frontend", "backend", "mobile", "fullstack", "custom"]);
    expect([...INSTALL_MODES]).toEqual([
      "minimal",
      "standard",
      "full",
      "integration",
      "custom",
      "script",
    ]);
    const verified = new Set(verifiedIntegrations().map((item) => item.id));
    for (const id of PROJECT_TARGETS) {
      const target = TARGETS[id];
      expect(target.id).toBe(id);
      expect(target.status).toBeTruthy();
      expect(target.tagline.length).toBeGreaterThan(0);
      expect(target.description.length).toBeGreaterThan(0);
      for (const moduleName of target.defaultModules) {
        expect(CUSTOM_MODULES).toContain(moduleName);
      }
      expect(
        target.defaultModules.includes("page") && target.defaultModules.includes("script"),
      ).toBe(false);
      for (const integration of target.recommendedIntegrations) {
        expect(verified, `${id} recommends unverified ${integration}`).toContain(integration);
      }
    }
    expect(TARGETS.mobile.status).toBe("foundation");
    expect(TARGETS.mobile.recommendedIntegrations).toEqual([]);
    expect(TARGETS.custom.defaultModules).toEqual([]);
    const lines = targetLines();
    expect(lines).toHaveLength(4);
    expect(lines.join("\n")).toContain("mobile");
    expect(lines.join("\n")).toContain("foundation");
  });

  it("resolves targets, modes, modules and aliases consistently", () => {
    expect(normalizeTarget("full-stack")).toBe("fullstack");
    expect(normalizeTarget(" Mobile ")).toBe("mobile");
    expect(normalizeTarget("unknown")).toBeUndefined();
    expect(normalizeMode("smart")).toBe("standard");
    expect(normalizeMode("auto")).toBe("standard");

    for (const target of ["frontend", "backend", "mobile", "fullstack"] as const) {
      const resolved = resolveInstallConfig({ target });
      expect(resolved.ok).toBe(true);
      expect(resolved.target).toBe(target);
      expect(resolved.mode).toBe("standard");
      expect(resolved.modules).toEqual(TARGETS[target].defaultModules);
    }

    expect(resolveInstallConfig({ mode: "minimal" })).toMatchObject({
      ok: true,
      modules: [],
      mode: "minimal",
    });
    expect(resolveInstallConfig({ mode: "script" }).modules).toEqual(["script"]);
    expect(resolveInstallConfig({ mode: "integration" }).modules).toEqual(["integration"]);
    expect(resolveInstallConfig({ mode: "custom", with: ["page", "docs"] }).modules).toEqual([
      "page",
      "docs",
    ]);
    expect(resolveInstallConfig({ target: "frontend", without: ["docs", "agent"] }).modules).toEqual([
      "page",
      "readme",
      "gitignore",
    ]);
    expect(resolveInstallConfig({ target: "custom", with: ["page"] }).modules).toEqual(["page"]);

    expect(resolveInstallConfig({ target: "nope" }).ok).toBe(false);
    expect(resolveInstallConfig({ target: "nope" }).error).toMatch(/Unknown target/);
    expect(resolveInstallConfig({ mode: "nope" }).ok).toBe(false);
    expect(resolveInstallConfig({ mode: "nope" }).error).toMatch(/Unknown install mode/);
    expect(resolveInstallConfig({ mode: "custom", with: ["nope"] }).error).toMatch(
      /Unknown module/,
    );
    expect(resolveInstallConfig({ target: "custom" }).error).toMatch(/requires at least one module/i);
    expect(resolveInstallConfig({ mode: "custom" }).error).toMatch(/requires --with/);
    expect(resolveInstallConfig({ mode: "custom", with: ["page", "script"] }).error).toMatch(
      /page and script/i,
    );
  });

  it("plans target files and npm scripts without conflicts", () => {
    for (const name of templateNamesForModules([...CUSTOM_MODULES])) {
      expect(existsSync(join(TEMPLATES, name)), `missing template ${name}`).toBe(true);
    }

    const frontend = resolveInstallConfig({ target: "frontend" });
    const backend = resolveInstallConfig({ target: "backend" });
    const mobile = resolveInstallConfig({ target: "mobile" });
    const fullstack = resolveInstallConfig({ target: "fullstack" });

    expect(templateNamesForModules(frontend.modules)).toEqual(
      expect.arrayContaining(["index.html", "main.kuza", "public/favicon.svg", "START.md"]),
    );
    expect(templateNamesForModules(backend.modules)).toContain("server.kuza");
    expect(templateNamesForModules(backend.modules)).not.toContain("index.html");
    expect(templateNamesForModules(mobile.modules)).toEqual(
      expect.arrayContaining([
        "index.html",
        "main.kuza",
        "public/manifest.webmanifest",
        "public/sw.js",
      ]),
    );
    expect(templateNamesForModules(fullstack.modules)).toEqual(
      expect.arrayContaining(["index.html", "main.kuza", "server.kuza"]),
    );

    expect(planScripts(frontend.modules, "frontend")).toEqual({
      dev: "kuza dev",
      start: "kuza dev",
      build: "kuza build",
      check: "kuza check",
    });
    expect(planScripts(backend.modules, "backend")).toEqual({
      dev: "kuza serve server.kuza",
      start: "kuza serve server.kuza",
      build: "kuza build",
      check: "kuza check",
    });
    expect(planScripts(mobile.modules, "mobile")).toEqual({
      dev: "kuza dev",
      start: "kuza dev",
      build: "kuza build",
      check: "kuza check",
    });
    expect(planScripts(fullstack.modules, "fullstack")).toEqual({
      dev: "kuza dev --with-server",
      start: "kuza dev --with-server",
      build: "kuza build",
      check: "kuza check",
      server: "kuza serve server.kuza",
    });

    const bundle: Record<string, string> = {};
    for (const name of templateNamesForModules([...CUSTOM_MODULES])) {
      bundle[name] = readFileSync(join(TEMPLATES, name), "utf8");
    }
    const plan = planBaseFiles(mobile.modules, {
      templates: bundle,
      packageName: "pocket",
      target: "mobile",
      docsHtml: "<!doctype html>",
      agentTemplate: "# rules\n",
    });
    expect(plan.files.map((file) => file.path)).toEqual(
      expect.arrayContaining([
        "index.html",
        "main.kuza",
        "public/manifest.webmanifest",
        "public/sw.js",
        "public/docs.html",
        "START.md",
        "AGENTS.md",
        ".env.example",
        "README.md",
        ".gitignore",
      ]),
    );
    expect(plan.scripts).toEqual(planScripts(mobile.modules, "mobile"));
  });
});

describe("kuza new CLI: targets, previews and wizard", () => {
  const cases = [
    {
      target: "frontend",
      present: ["index.html", "main.kuza", "public/docs.html", "START.md"],
      absent: ["server.kuza", "public/manifest.webmanifest", "public/sw.js", "AGENTS.md", ".env.example"],
      scripts: { dev: "kuza dev", start: "kuza dev", build: "kuza build", check: "kuza check" },
    },
    {
      target: "backend",
      present: ["server.kuza", "public/docs.html", "START.md", "AGENTS.md"],
      absent: ["index.html", "main.kuza", "public/manifest.webmanifest", "public/sw.js"],
      scripts: {
        dev: "kuza serve server.kuza",
        start: "kuza serve server.kuza",
        build: "kuza build",
        check: "kuza check",
      },
    },
    {
      target: "fullstack",
      present: ["index.html", "main.kuza", "server.kuza", "public/docs.html"],
      absent: ["public/manifest.webmanifest", "public/sw.js"],
      scripts: {
        dev: "kuza dev --with-server",
        start: "kuza dev --with-server",
        build: "kuza build",
        check: "kuza check",
        server: "kuza serve server.kuza",
      },
    },
  ] as const;

  it.each(cases)("creates a $target project via --target and --json", (item) => {
    const dir = tempProject();
    const result = runCli(dir, ["new", "app", "--target", item.target, "--json"]);
    expect(result.status, result.stderr).toBe(0);
    const report = JSON.parse(result.stdout);
    expect(report.ok).toBe(true);
    expect(report.target).toBe(item.target);
    expect(report.mode).toBe("standard");
    expect(report.detection.kind).toBe("empty");
    const app = join(dir, "app");
    for (const file of item.present) expect(existsSync(join(app, file)), file).toBe(true);
    for (const file of item.absent) expect(existsSync(join(app, file)), file).toBe(false);
    const pkg = readJson<{ dependencies: Record<string, string>; scripts: Record<string, string> }>(
      join(app, "package.json"),
    );
    expect(pkg.dependencies["kuza-lang"]).toMatch(/^\^6\./);
    expect(pkg.scripts).toMatchObject(item.scripts);
    expect(result.stdout).not.toMatch(CYRILLIC_OR_REPLACEMENT);
  });

  it("supports custom target modules via --with", () => {
    const dir = tempProject();
    const result = runCli(dir, [
      "new",
      "combo",
      "--target",
      "custom",
      "--with",
      "page,server,docs",
      "--json",
    ]);
    expect(result.status, result.stderr).toBe(0);
    const report = JSON.parse(result.stdout);
    expect(report.ok).toBe(true);
    expect(report.target).toBe("custom");
    expect(report.mode).toBe("custom");
    const app = join(dir, "combo");
    for (const file of ["index.html", "main.kuza", "server.kuza", "public/docs.html"]) {
      expect(existsSync(join(app, file)), file).toBe(true);
    }
    for (const file of ["AGENTS.md", ".env.example", "README.md"]) {
      expect(existsSync(join(app, file)), file).toBe(false);
    }
  });

  it("prints the plan for --dry-run and writes nothing", () => {
    const dir = tempProject();
    const result = runCli(dir, [
      "new",
      "preview",
      "--target",
      "mobile",
      "--dry-run",
      "--json",
    ]);
    expect(result.status, result.stderr).toBe(0);
    const report = JSON.parse(result.stdout);
    expect(report.ok).toBe(true);
    expect(report.dryRun).toBe(true);
    expect(report.created).toEqual(
      expect.arrayContaining([
        "index.html",
        "main.kuza",
        "public/manifest.webmanifest",
        "public/sw.js",
      ]),
    );
    expect(existsSync(join(dir, "preview"))).toBe(false);
    expect(readdirSync(dir)).toEqual([]);
  });

  it("reports an unknown target with a clear error and exit code 1", () => {
    const dir = tempProject();
    const result = runCli(dir, ["new", "bad", "--target", "nope", "--json"]);
    expect(result.status).toBe(1);
    const report = JSON.parse(result.stdout);
    expect(report.ok).toBe(false);
    expect(report.message).toMatch(/Unknown target "nope"/);
    expect(existsSync(join(dir, "bad"))).toBe(false);
  });

  it("lists targets from the shared planner", () => {
    const dir = tempProject();
    const result = runCli(dir, ["new", "--list-targets"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Development targets");
    for (const id of ["frontend", "backend", "mobile", "fullstack"]) {
      expect(result.stdout).toContain(id);
    }
    expect(result.stdout).toContain("foundation");
    expect(result.stdout).not.toMatch(CYRILLIC_OR_REPLACEMENT);
  });

  it("runs the interactive wizard through --interactive and creates the chosen target", () => {
    const dir = tempProject();
    // folder, target 3 (mobile), no integrations, confirm
    const result = runCli(dir, ["new", "--interactive"], {
      input: "wizapp\n3\n\ny\n",
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("Kuza project setup");
    expect(result.stdout).toContain("Target:       mobile");
    expect(result.stdout).toContain("AI:           optional");
    expect(result.stdout).not.toMatch(CYRILLIC_OR_REPLACEMENT);
    const app = join(dir, "wizapp");
    expect(existsSync(join(app, "main.kuza"))).toBe(true);
    expect(existsSync(join(app, "public", "manifest.webmanifest"))).toBe(true);
    expect(existsSync(join(app, "public", "sw.js"))).toBe(true);
  });

  it("cancels the interactive wizard without writing files", () => {
    const dir = tempProject();
    // folder, target 1 (frontend), no integrations, decline
    const result = runCli(dir, ["new", "--interactive"], {
      input: "cancelled\n1\n\nn\n",
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("Cancelled");
    expect(readdirSync(dir)).toEqual([]);
  });

  it("falls back to non-interactive defaults when stdin is not a TTY", () => {
    const dir = tempProject();
    const result = runCli(dir, ["new"]);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("Mode: standard");
    expect(existsSync(join(dir, "main.kuza"))).toBe(true);
  });
});

describe("mobile PWA foundation", () => {
  it("scaffolds, builds and serves an installable app shell over HTTP", async () => {
    const dir = tempProject();
    const created = runCli(dir, ["new", "pocket", "--target", "mobile", "--json"]);
    expect(created.status, created.stderr).toBe(0);
    const report = JSON.parse(created.stdout);
    expect(report.ok).toBe(true);
    expect(report.target).toBe("mobile");
    const app = join(dir, "pocket");
    for (const file of [
      "index.html",
      "main.kuza",
      "public/favicon.svg",
      "public/styles.css",
      "public/manifest.webmanifest",
      "public/sw.js",
      "public/docs.html",
      "START.md",
      "README.md",
      ".gitignore",
    ]) {
      expect(existsSync(join(app, file)), file).toBe(true);
    }
    expect(existsSync(join(app, "server.kuza"))).toBe(false);
    const pkg = readJson<{ scripts: Record<string, string>; dependencies: Record<string, string> }>(
      join(app, "package.json"),
    );
    expect(pkg.scripts).toMatchObject({
      dev: "kuza dev",
      start: "kuza dev",
      build: "kuza build",
      check: "kuza check",
    });
    expect(pkg.scripts.server).toBeUndefined();
    expect(pkg.dependencies["kuza-lang"]).toMatch(/^\^6\./);

    const index = readFileSync(join(app, "index.html"), "utf8");
    expect(index).toContain("viewport-fit=cover");
    expect(index).toContain('rel="manifest"');
    expect(index).toContain("/install.js");
    const install = readFileSync(join(app, "public", "install.js"), "utf8");
    expect(install).toContain("serviceWorker");
    expect(install).toContain("/sw.js");
    expect(index).toContain("{main.kuza}");

    const manifest = readJson<{
      name: string;
      short_name: string;
      start_url: string;
      scope: string;
      display: string;
      orientation: string;
      theme_color: string;
      background_color: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
    }>(join(app, "public", "manifest.webmanifest"));
    expect(manifest.name).toBe("Kuza mobile app");
    expect(manifest.short_name).toBe("Kuza");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.orientation).toBe("portrait");
    expect(manifest.theme_color).toBeTruthy();
    expect(manifest.background_color).toBeTruthy();
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: "/icon-192.png", sizes: "192x192", type: "image/png" }),
        expect.objectContaining({ src: "/icon-512.png", sizes: "512x512", type: "image/png" }),
        expect.objectContaining({
          src: "/favicon.svg",
          sizes: "any",
          type: "image/svg+xml",
          purpose: "any maskable",
        }),
      ]),
    );

    const sw = readFileSync(join(app, "public", "sw.js"), "utf8");
    expect(sw).toContain("kuza-starter-v2");
    expect(sw).toContain('addEventListener("install"');
    expect(sw).toContain('addEventListener("activate"');
    expect(sw).toContain('addEventListener("fetch"');
    expect(sw).toContain("caches.open");
    expect(sw).toContain("caches.match");

    const main = readFileSync(join(app, "main.kuza"), "utf8");
    expect(main).toContain("view App<>");
    expect(main).toContain("Install app");
    expect(main).toContain("Build with Kuza.");

    const built = runCli(app, ["build"]);
    expect(built.status, built.stderr).toBe(0);
    expect(built.stdout).not.toMatch(CYRILLIC_OR_REPLACEMENT);
    const dist = join(app, "dist");
    for (const file of [
      "index.html",
      "favicon.svg",
      "styles.css",
      "manifest.webmanifest",
      "sw.js",
      "docs.html",
    ]) {
      expect(existsSync(join(dist, file)), file).toBe(true);
    }
    const builtIndex = readFileSync(join(dist, "index.html"), "utf8");
    expect(builtIndex).toContain('rel="manifest"');
    expect(builtIndex).toContain("/install.js");
    expect(builtIndex).not.toContain("{main.kuza}");
    const builtManifest = readJson<{ display: string; start_url: string }>(
      join(dist, "manifest.webmanifest"),
    );
    expect(builtManifest.display).toBe("standalone");
    expect(builtManifest.start_url).toBe("/");

    const mime: Record<string, string> = {
      ".html": "text/html; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".webmanifest": "application/manifest+json",
      ".svg": "image/svg+xml",
    };
    const server = createServer((request, response) => {
      try {
        const urlPath = decodeURIComponent((request.url || "/").split("?")[0] || "/");
        const relativePath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
        const filePath = resolve(dist, relativePath);
        if (!filePath.startsWith(resolve(dist))) {
          response.writeHead(403);
          response.end("Forbidden");
          return;
        }
        if (!existsSync(filePath) || !statSync(filePath).isFile()) {
          response.writeHead(404);
          response.end("Not found");
          return;
        }
        response.writeHead(200, {
          "content-type": mime[extname(filePath)] ?? "application/octet-stream",
        });
        response.end(readFileSync(filePath));
      } catch {
        response.writeHead(500);
        response.end("Error");
      }
    });
    await new Promise<void>((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
    try {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      const base = `http://127.0.0.1:${port}`;
      const home = await fetch(`${base}/`);
      expect(home.status).toBe(200);
      expect(home.headers.get("content-type")).toContain("text/html");
      expect(await home.text()).toContain("Build with Kuza.");

      const manifestRes = await fetch(`${base}/manifest.webmanifest`);
      expect(manifestRes.status).toBe(200);
      expect(manifestRes.headers.get("content-type")).toContain("manifest+json");
      expect((await manifestRes.json()).display).toBe("standalone");

      const workerRes = await fetch(`${base}/sw.js`);
      expect(workerRes.status).toBe(200);
      expect(workerRes.headers.get("content-type")).toContain("javascript");
      expect(await workerRes.text()).toContain("kuza-starter-v2");

      const iconRes = await fetch(`${base}/favicon.svg`);
      expect(iconRes.status).toBe(200);
      expect(iconRes.headers.get("content-type")).toContain("image/svg+xml");
    } finally {
      await new Promise<void>((resolveClose) => server.close(() => resolveClose()));
    }
  });

  it("keeps native mobile integrations clearly unverified", async () => {
    const { installProject } = await import("../dist/scaffold.js");
    const dir = tempProject();
    const capacitor = installProject(dir, { mode: "integration", integrations: ["capacitor"] });
    expect(capacitor.ok).toBe(false);
    expect(capacitor.message).toMatch(/candidate/i);
    expect(existsSync(join(dir, "package.json"))).toBe(false);
    const rn = installProject(dir, { mode: "integration", integrations: ["react-native"] });
    expect(rn.ok).toBe(false);
    expect(rn.message).toMatch(/candidate|planned/i);
    const all = allIntegrations();
    const capacitorEntry = all.find((item) => item.id === "capacitor");
    expect(capacitorEntry?.status).not.toBe("verified");
  });
});

describe("CLI help and AI diagnostics", () => {
  it("kuza --help is grouped, English and mentions targets and diagnostics", () => {
    const dir = tempProject();
    const result = runCli(dir, ["--help"]);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("Create a project");
    expect(result.stdout).toContain("new <folder> --target mobile");
    expect(result.stdout).toContain("ai --doctor");
    expect(result.stdout).toContain("agent --doctor");
    expect(result.stdout).toContain("docs");
    expect(result.stdout).not.toMatch(CYRILLIC_OR_REPLACEMENT);
  });

  it("kuza new --help documents targets, modes and flags", () => {
    const dir = tempProject();
    const result = runCli(dir, ["new", "--help"]);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("Development targets");
    for (const value of ["frontend", "backend", "mobile", "fullstack", "custom", "foundation"]) {
      expect(result.stdout).toContain(value);
    }
    for (const flag of ["--target", "--mode", "--integration", "--with", "--without", "--dry-run", "--json"]) {
      expect(result.stdout).toContain(flag);
    }
    expect(result.stdout).not.toMatch(CYRILLIC_OR_REPLACEMENT);
  });

  it.each([
    ["types", ["main.kuza", "--out", "types", "--stdout", "--package", "--json", "--help"]],
    ["remove", ["--dry-run", "--json", "--help"]],
    ["integrate", ["--check", "--dry-run", "--json", "--help"]],
  ])("kuza %s --help documents usage, flags and examples", (command, expected) => {
    const dir = tempProject();
    const result = runCli(dir, [command, "--help"]);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("Usage:");
    expect(result.stdout).toContain("Examples");
    expect(result.stdout).toContain("--help");
    for (const value of expected) expect(result.stdout).toContain(value);
    expect(result.stdout).not.toMatch(CYRILLIC_OR_REPLACEMENT);
  });

  it.each([
    ["ai", "--doctor"],
    ["agent", "--doctor"],
  ])("kuza %s %s works without API keys and is English-only", (command, flag) => {
    const dir = tempProject();
    const result = runCli(dir, [command, flag]);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("Kuza AI doctor");
    expect(result.stdout).toMatch(/AI is not configured/);
    expect(result.stdout).toContain("Kuza itself works without any AI key");
    expect(result.stdout).toContain("Project context");
    expect(result.stdout).not.toMatch(CYRILLIC_OR_REPLACEMENT);
  });
});

describe("English documentation and generated site consistency", () => {
  it("all official Markdown files are English-only and present", () => {
    const required = [
      "README.md",
      "KUZA_LANGUAGE_DESIGN.md",
      "packages/core/README.md",
      "docs/commands.md",
      "docs/adapters.md",
      "docs/benchmarks.md",
      "docs/mobile.md",
      "docs/typescript.md",
      "docs/integrations/README.md",
      "examples/monorepo-shared-contract/README.md",
    ];
    for (const file of required) expect(existsSync(join(ROOT, file)), file).toBe(true);
    const verified = verifiedIntegrations();
    for (const item of verified) {
      const doc = readFileSync(join(ROOT, item.docs!), "utf8");
      expect(doc).not.toMatch(CYRILLIC_OR_REPLACEMENT);
      expect(doc).toContain("## Install");
    }
    const mdFiles = walkFiles(
      ROOT,
      new Set(["node_modules", ".git", "dist", ".vscode-test", "site", ".kuza"]),
      ".md",
    );
    expect(mdFiles.length).toBeGreaterThan(40);
    for (const file of mdFiles) {
      const content = readFileSync(file, "utf8");
      expect(content, relative(ROOT, file)).not.toMatch(CYRILLIC_OR_REPLACEMENT);
    }
  });

  it("docsHtml() is self-contained, searchable and includes every command", () => {
    const html = docsHtml();
    expect(html).not.toMatch(CYRILLIC_OR_REPLACEMENT);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('id="sidebar"');
    expect(html).toContain('id="q"');
    expect(html).toContain('id="q-inline"');
    expect(html).toContain('aria-label="Search documentation"');
    expect(html).toContain("data-search=");
    expect(html).toContain("/");
    expect(html).not.toMatch(/<script[^>]+src=/i);
    expect(html).toContain(`${COMMANDS.length} built-in commands`);
    expect(html).toContain(`${STRUCTURES.length} structures`);
    expect(html).toContain(`${KEYWORDS.length} keywords`);
    expect(COMMANDS.length).toBe(202);
    expect(CATEGORIES.length).toBe(18);
    expect(html).toContain("Android packaging");
    expect(html).toContain("Install modes and modules");
    expect(html).not.toContain("await &gt;&gt;");
    for (const command of COMMANDS) {
      expect(html, command.name).toContain(`data-search="`);
      expect(html, command.name).toContain(command.name);
    }
  });

  it("generated site data matches the catalogue and the shared planner", () => {
    const landingScript = readFileSync(join(ROOT, "site", "data", "integrations.js"), "utf8");
    const landingCtx: { window: { KUZA_DATA?: Record<string, any> } } = { window: {} };
    runInNewContext(landingScript, landingCtx);
    const landing = landingCtx.window.KUZA_DATA!;
    const all = allIntegrations();
    const verified = verifiedIntegrations();
    const expectedCounts = { verified: 0, candidate: 0, planned: 0 } as Record<string, number>;
    for (const item of all) expectedCounts[item.status] += 1;
    expect(landing.counts).toEqual(expectedCounts);
    expect(landing.total).toBe(all.length);
    expect(landing.counts.verified).toBe(verified.length);
    expect(landing.total).toBe(all.length);
    expect(landing.version).toBe(readJson<{ version: string }>(join(ROOT, "packages", "cli", "package.json")).version);
    expect(landing.coreVersion).toBe(VERSION);
    expect(landing.commandCount).toBe(COMMANDS.length);
    expect(landing.integrations.map((item: { id: string }) => item.id)).toEqual(
      all.map((item) => item.id),
    );
    for (const item of landing.integrations) {
      expect(["verified", "candidate", "planned"]).toContain(item.status);
      expect(item.summary.length).toBeGreaterThan(0);
    }

    const featuredScript = readFileSync(join(ROOT, "site", "data", "featured.js"), "utf8");
    const featuredCtx: { window: { KUZA_FEATURED?: Array<{ id: string; status: string }> } } = { window: {} };
    runInNewContext(featuredScript, featuredCtx);
    expect(featuredCtx.window.KUZA_FEATURED!.length).toBeGreaterThan(10);
    expect(featuredCtx.window.KUZA_FEATURED!.filter((item) => item.status === "verified").length).toBeGreaterThan(10);
    expect(readFileSync(join(ROOT, "site", "docs.html"), "utf8")).toBe(docsHtml());
  });

  it("site pages and generated assets are English-only and reference real artifacts", () => {
    const siteDir = join(ROOT, "site");
    const files = walkFiles(siteDir, new Set(), undefined);
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content, relative(ROOT, file)).not.toMatch(CYRILLIC_OR_REPLACEMENT);
    }
    const index = readFileSync(join(siteDir, "index.html"), "utf8");
    const installer = readFileSync(join(siteDir, "installer.html"), "utf8");
    expect(index).toContain('src="data/featured.js"');
    expect(index).toContain('src="app.js"');
    expect(installer).toContain("docs.html#targets");
    expect(readFileSync(join(siteDir, "docs.html"), "utf8")).toBe(docsHtml());
    expect(readFileSync(join(siteDir, "app.js"), "utf8")).toContain("KUZA_FEATURED");
  });
});
