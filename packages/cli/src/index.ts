#!/usr/bin/env node
/**
 * ТОЧКА ВХОДА CLI.
 *
 *   kuza / kuza repl            консоль
 *   kuza new <dir>              новый проект (alias: init, create)
 *   kuza start / dev            localhost
 *   kuza build                  dist/
 *   kuza check                  проверка без запуска
 *   kuza serve server.kuza      backend
 *   kuza ai "вопрос" --file ... ИИ, который читает файлы проекта
 *   kuza help                   справка
 */

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  watchFile,
  writeFileSync,
} from "node:fs";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { createServer, request as httpRequest } from "node:http";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import {
  FILE_EXT,
  NAME,
  VERSION,
  analyzeDts,
  compile,
  diagnoseTypesEntry,
  formatDiagnostic,
  generateDeclarations,
  run,
  validateDeclarations,
} from "kuza-core";
import {
  applyBuildHooks,
  applyCompileHooks,
  applyRunHooks,
  loadProjectConfig,
  type LoadedConfig,
} from "./config.js";
import { runAgentTask } from "./agent.js";
import { androidCommand } from "./android.js";
import { classifyIntent } from "./agent-intent.js";
import { runAiQuestion } from "./ask.js";
import { resolveAiConfig } from "./ai.js";
import { docsHtml } from "./docs-html.js";
import { openInBrowser } from "./open.js";
import { startRepl } from "./repl.js";
import { t } from "./i18n.js";
import {
  bold,
  code,
  danger,
  dim,
  primary,
  printBanner,
  success,
  warning,
} from "./ui.js";
import { installProject, uninstallProject, formatInstallReport, type InstallReport } from "./scaffold.js";
import { ROADMAP_INTEGRATIONS, VERIFIED_INTEGRATIONS, integrationSummary } from "./integrations/index.js";
import { findIntegrationForCli, checkProjectIntegrations, inspectIntegration, installedPackageVersion, searchIntegrations } from "./integrations/diagnostics.js";
import {
  ADAPTER_LIFECYCLE,
  applyAdapter,
  discoverAdapters,
  readDeclarationsFile,
  readPackageManifest,
} from "./adapters.js";
import { targetLines } from "./project-plan.js";
import { runNewWizard, type NewWizardResult } from "./wizard.js";

const argv = process.argv.slice(2);
let cachedConfig: LoadedConfig | undefined;

/** Короткие команды: kuza d = kuza dev, kuza b = kuza build. */
const ALIASES: Record<string, string> = {
  n: "new",
  d: "dev",
  b: "build",
  c: "check",
  r: "run",
  s: "serve",
  a: "ai",
  g: "agent",
  u: "upgrade",
  h: "help",
  v: "version",
};

/** Версия самого CLI (VERSION из kuza-core — это версия языка/ядра). */
const CLI_VERSION = (
  JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
    version: string;
  }
).version;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function printEntry(entry: { type: string; message: string }): void {
  switch (entry.type) {
    case "error":
      console.log(danger("✕ " + entry.message));
      break;
    case "warn":
      console.log(warning("⚠ " + entry.message));
      break;
    case "info":
      console.log(dim("› " + entry.message));
      break;
    default:
      console.log(entry.message);
  }
}

function usage(): void {
  const ex = `main${FILE_EXT}`;
  const line = (command: string, description: string): void => {
    console.log(`  ${primary("kuza")} ${command.padEnd(38)} ${dim(description)}`);
  };
  console.log("");
  console.log(bold(`${NAME} ${CLI_VERSION}`) + dim(` (core ${VERSION}) — a language and toolkit for web, server and mobile apps`));
  console.log("");
  console.log(bold("Create a project"));
  line("new <folder>", "interactive project setup (aliases: init, create)");
  line("new <folder> --target frontend", "website / browser app starter");
  line("new <folder> --target backend", "HTTP server starter (server.kuza)");
  line("new <folder> --target mobile", "installable mobile web app (PWA foundation)");
  line("new <folder> --target fullstack", "frontend + backend in one project");
  line("new <folder> --target custom --with page,server", "choose modules explicitly");
  line("new <folder> --integration zod", "add a verified integration while creating");
  line("new . --mode minimal", "add only package.json + kuza-lang to an existing project");
  line("new --list-targets", "print available development targets");
  console.log("");
  console.log(bold("Develop"));
  line("", "interactive REPL");
  line("start | dev", "dev server at http://localhost:5173");
  line("build", "build the current project into dist/");
  line("run " + ex, "run a file");
  line("check", "compile every .kuza file without running");
  line("serve " + ex, "start an HTTP server from routes");
  line("android init|sync|build", "package the web app with Capacitor for Android");
  line("watch " + ex + " [--web]", "rebuild or rerun on change");
  console.log("");
  console.log(bold("Integrations and packages"));
  line("integrations", "list verified integrations and the roadmap catalog");
  line("integrate <id>", "safely add a verified integration (alias: add)");
  line("inspect [id]", "check installed versions, diagnostics and recommendations");
  line("adapters", "discover and validate third-party adapters (Adapter SDK)");
  line("types <file.kuza>", "generate .d.ts, or analyze a package with --package");
  line("remove", "remove kuza-lang from package.json, keep your files");
  console.log("");
  console.log(bold("Docs and AI"));
  line("docs", "open the local reference (public/docs.html) in your browser");
  line("welcome", "open the bundled offline Kuza welcome page");
  line('ai "question"', "AI assistant that reads your project files");
  line("ai --doctor", "show AI provider configuration and how to fix it");
  line('agent "task"', "AI developer: reads, edits, installs and checks (alias: do)");
  line("agent --init", "create AGENTS.md rules for the agent");
  line("agent --mode creative", "precise | creative | engineering");
  line("agent --doctor", "AI setup plus project context overview");
  console.log("");
  console.log(bold("Maintenance"));
  line("doctor", "diagnose stale global install / PATH issues");
  line("upgrade", "update kuza-lang in this project");
  line("help", "show this help");
  line("--version", "show CLI and core versions");
  console.log("");
  console.log(dim("Installation modes: ") + code("minimal") + dim(" dependency only · ") +
    code("standard") + dim(" smart starter · ") + code("full") + dim(" all starter files · ") +
    code("integration") + dim(" one integration · ") + code("custom") + dim(" --with modules · ") +
    code("script") + dim(" console program"));
  console.log(dim("Shortcuts: n new · d dev · b build · c check · r run · s serve · a ai · g agent · u upgrade"));
  console.log("");
  console.log(dim("Typical flow: ") + code("npm install kuza-lang") + dim(" → ") +
    code("npx kuza new my-app --target fullstack") + dim(" → ") + code("npm install && npm run dev"));
  console.log(dim("More: ") + code("kuza new --help") + dim(" · ") + code("kuza integrations") + dim(" · ") + code("kuza docs"));
  console.log("");
}

function flagValue(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

/** Диагностика «обычный kuza не работает, а npx kuza работает». */
function doctorCommand(): void {
  console.log("");
  console.log(bold("Kuza doctor") + dim(" — checking which CLI your terminal actually runs"));
  console.log(dim(`running: ${process.execPath} ${process.argv[1] ?? ""}`));
  console.log(`local CLI: ${primary(CLI_VERSION)}  core: ${VERSION}`);

  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const global = spawnSync(npm, ["ls", "-g", "kuza-lang", "--depth=0"], {
    encoding: "utf8",
    shell: false,
    windowsHide: true,
  });
  const globalText = `${global.stdout ?? ""}${global.stderr ?? ""}`.trim();
  console.log(`global: ${globalText || "(not installed)"}`);

  const finder = process.platform === "win32" ? "where" : "which";
  const paths = spawnSync(finder, ["kuza"], { encoding: "utf8", shell: false, windowsHide: true });
  console.log(`${finder} kuza:\n${(paths.stdout || paths.stderr || "(not found)").trim()}`);

  const stale = /kuza-lang@(\d+)\.(\d+)\.(\d+)/.exec(globalText);
  if (stale && `${stale[1]}.${stale[2]}.${stale[3]}` !== CLI_VERSION) {
    console.log("");
    console.log(warning(`Your global kuza-lang is ${stale[0]} — older than the CLI in this folder (${CLI_VERSION}).`));
    console.log(dim(`That is why plain "kuza" lacks new commands such as /agent. Fix it with:`));
    console.log(code("npm install -g kuza-lang@latest"));
  }

  if (process.platform === "win32") {
    const ps = spawnSync(
      "powershell",
      ["-NoProfile", "-Command", "Get-ExecutionPolicy -Scope CurrentUser"],
      { encoding: "utf8", shell: false, windowsHide: true },
    );
    const policy = (ps.stdout ?? "").trim() || "(unknown)";
    console.log(dim(`PowerShell execution policy (CurrentUser): ${policy}`));
    if (/Restricted|AllSigned|Undefined/i.test(policy)) {
      console.log(warning("PowerShell blocks kuza.ps1 with this policy. Fix it with:"));
      console.log(code("Set-ExecutionPolicy -Scope CurrentUser RemoteSigned"));
      console.log(dim("or simply use npx kuza until the global install is updated."));
    }
  }
  console.log("");
}

function newHelp(): void {
  console.log("");
  console.log(bold("kuza new") + dim(" — create a Kuza project or add Kuza to an existing one"));
  console.log("");
  console.log("Usage:");
  console.log(`  kuza new [folder] [--target frontend|backend|mobile|fullstack|custom] [options]`);
  console.log("");
  console.log(bold("Development targets"));
  for (const line of targetLines()) console.log("  " + line);
  console.log("  custom     Pick individual modules with --with");
  console.log("");
  console.log(bold("Options"));
  console.log("  --target <name>         Project shape (frontend, backend, mobile, fullstack, custom)");
  console.log("  --mode <mode>           minimal | standard | full | integration | custom | script");
  console.log("  --integration <id>      Add a verified integration (repeatable or comma-separated)");
  console.log("  --with <modules>        Modules for custom: page,script,server,mobile,docs,agent,env,readme,gitignore");
  console.log("  --without <modules>     Remove modules from the default plan");
  console.log("  --dir <folder>          Target folder (same as the positional argument)");
  console.log("  --interactive           Force the interactive setup wizard");
  console.log("  --dry-run               Show the plan without writing files");
  console.log("  --force                 Overwrite existing files (use with care)");
  console.log("  --allow-root            Allow writing to a monorepo workspace root");
  console.log("  --json                  Print the install report as JSON");
  console.log("  --list-targets          List development targets and exit");
  console.log("");
  console.log(bold("Modes"));
  console.log("  standard    New/empty folder: full starter. Existing project: dependency only.");
  console.log("  minimal     Add package.json + kuza-lang only. No files, no scripts.");
  console.log("  full        Add every starter file; existing files are kept unless --force.");
  console.log("  integration Requires --integration <id>; adds only that integration.");
  console.log("  custom      Exact modules via --with (and optional --without).");
  console.log("  script      Console program (main.kuza compiled from main-script.kuza).");
  console.log("");
  console.log(bold("Examples"));
  console.log(code("kuza new my-site") + dim("                         # interactive setup in a terminal"));
  console.log(code("kuza new api --target backend --integration express"));
  console.log(code("kuza new shop --target fullstack --integration zod"));
  console.log(code("kuza new app --target mobile"));
  console.log(code("kuza new . --mode minimal") + dim("                # add Kuza to an existing project"));
  console.log("");
}

function typesHelp(): void {
  console.log("");
  console.log(bold("kuza types") + dim(" — generate .d.ts declarations or analyze an installed package"));
  console.log("");
  console.log("Usage:");
  console.log("  kuza types <file.kuza> [--out <folder>] [--stdout] [--json]");
  console.log("  kuza types --package <name> [--dir <folder>] [--json]");
  console.log("");
  console.log(bold("Options"));
  console.log("  --package <name>        Analyze the .d.ts of an installed npm package");
  console.log("  --out <folder>          Write declarations to a folder (default: next to the .kuza file)");
  console.log("  --stdout                Print declarations instead of writing a file");
  console.log("  --dir <folder>          Project folder used with --package (default: current directory)");
  console.log("  --json                  Print the result as JSON");
  console.log("  --help, -h              Show this help");
  console.log("");
  console.log(bold("Examples"));
  console.log(code("kuza types main.kuza") + dim("                       # writes main.d.ts"));
  console.log(code("kuza types main.kuza --out dist/types --json"));
  console.log(code("kuza types --package zod --json") + dim("            # inspect installed types"));
  console.log("");
}

function removeHelp(): void {
  console.log("");
  console.log(bold("kuza remove") + dim(" — remove kuza-lang from package.json and keep your files"));
  console.log("");
  console.log("Usage:");
  console.log("  kuza remove [folder] [--dry-run] [--json]");
  console.log("");
  console.log(bold("Options"));
  console.log("  --dir <folder>          Project folder (default: current directory)");
  console.log("  --dry-run               Show what would change without editing package.json");
  console.log("  --json                  Print the removal report as JSON");
  console.log("  --help, -h              Show this help");
  console.log("");
  console.log(bold("Examples"));
  console.log(code("kuza remove") + dim("                               # remove from the current project"));
  console.log(code("kuza remove --dry-run --json"));
  console.log("");
  console.log(dim("Alias: uninstall. Only the kuza-lang dependency is removed; your source files stay intact."));
  console.log("");
}

function integrateHelp(): void {
  console.log("");
  console.log(bold("kuza integrate") + dim(" — safely add a verified integration to a project"));
  console.log("");
  console.log("Usage:");
  console.log("  kuza integrate <id> [folder] [options]");
  console.log("  kuza integrate <id> --check [folder] [--json]");
  console.log("");
  console.log(bold("Options"));
  console.log("  --check                 Show package status and recommendations without writing");
  console.log("  --dir <folder>          Target project folder (default: current directory)");
  console.log("  --dry-run               Show the install plan without writing files");
  console.log("  --force                 Overwrite existing files (use with care)");
  console.log("  --allow-root            Allow writing to a monorepo workspace root");
  console.log("  --json                  Print the install report as JSON");
  console.log("  --help, -h              Show this help");
  console.log("");
  console.log(bold("Examples"));
  console.log(code("kuza integrations") + dim("                          # list verified integrations"));
  console.log(code("kuza integrate zod") + dim("                        # add zod and its example files"));
  console.log(code("kuza integrate express --check --json"));
  console.log("");
  console.log(dim("Alias: add. Only verified integrations install; candidate and planned entries are refused."));
  console.log("");
}

function maskSecret(value: string | undefined): string {
  if (!value) return "(not set)";
  if (value.length <= 8) return "****";
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

/** `kuza ai --doctor` / `kuza agent --doctor`: explain AI configuration without calling a provider. */
function aiDoctorCommand(): void {
  const config = resolveAiConfig();
  console.log("");
  console.log(bold("Kuza AI doctor") + dim(" — configuration and project context"));
  if (config) {
    console.log(success(`✓ AI is configured (${config.provider})`));
    console.log(`  model:   ${config.model}`);
    console.log(`  baseUrl: ${config.baseUrl}`);
    console.log(`  key:     ${maskSecret(config.apiKey)}`);
  } else {
    console.log(warning("AI is not configured. Kuza itself works without any AI key."));
    console.log(dim("To enable `kuza ai` and `kuza agent`:"));
    console.log("  1. Copy .env.example to .env (or export variables in your shell).");
    console.log("  2. Set one of: KUZA_AI_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY.");
    console.log("  3. Optional: KUZA_AI_PROVIDER=openai|anthropic, KUZA_AI_MODEL, KUZA_AI_BASE_URL.");
  }
  const routing = ["KUZA_AI_ROUTE", "KUZA_AI_MODE", "KUZA_AI_MODEL_SIMPLE", "KUZA_AI_MODEL", "KUZA_AI_MODEL_COMPLEX"]
    .filter((name) => process.env[name])
    .map((name) => `${name}=${process.env[name]}`);
  if (routing.length) console.log("  routing: " + routing.join(" · "));

  console.log("");
  console.log(bold("Project context"));
  const instructions = ["AGENTS.md", "KUZA.md", "CLAUDE.md", join("docs", "AGENTS.md")];
  const found = instructions.filter((name) => existsSync(join(process.cwd(), name)));
  console.log(`  instructions: ${found.length ? found.join(", ") : "(none — run `kuza agent --init`)"}`);
  console.log(`  .env:         ${existsSync(join(process.cwd(), ".env")) ? "present" : "not found"}`);
  const entries = existsSync(join(process.cwd(), "main.kuza"))
    ? "main.kuza"
    : existsSync(join(process.cwd(), "server.kuza"))
      ? "server.kuza"
      : "(no entry .kuza file found)";
  console.log(`  entry:        ${entries}`);
  console.log(`  integrations: ${VERIFIED_INTEGRATIONS.length} verified · inspect with \`kuza integrations --installed\``);
  console.log("");
  console.log(dim('Try: kuza ai "explain main.kuza"  ·  kuza agent "add a /health route" --yes'));
  console.log("");
}

function fail(text: string): void {
  console.error(danger(text));
  process.exitCode = 1;
}

async function config(): Promise<LoadedConfig> {
  if (!cachedConfig) cachedConfig = await loadProjectConfig(process.cwd());
  for (const warningText of cachedConfig.warnings) console.log(warning(warningText));
  return cachedConfig;
}

/** Читать use "./helpers.kuza" относительно файла, который его импортирует. */
function moduleResolver(entryPath: string) {
  return (specifier: string, from?: string) => {
    const filename = resolve(dirname(from ?? entryPath), specifier);
    return { source: readFileSync(filename, "utf8"), filename };
  };
}

function compilePrepared(prepared: string, filename: string, standalone = true) {
  return compile(prepared, {
    standalone,
    filename,
    resolveModule: moduleResolver(filename),
  });
}

function compileSource(source: string, filename: string, cfg: LoadedConfig, standalone = true) {
  return compilePrepared(applyCompileHooks(cfg, { source, filename }), filename, standalone);
}

async function runFile(file: string): Promise<void> {
  const path = resolve(file);
  if (!existsSync(path)) {
    fail(`${t("fileNotFound")}: ${file}`);
    return;
  }

  const cfg = await config();
  const source = readFileSync(path, "utf8");
  const prepared = applyCompileHooks(cfg, { source, filename: path });
  const compiled = compilePrepared(prepared, path);
  if (!compiled.ok) {
    console.error(danger(`${t("compileError")}: ${basename(path)}`));
    console.error(danger(formatDiagnostic(compiled.errors[0]!, source)));
    process.exitCode = 1;
    return;
  }

  console.log(dim(`${t("running")} ${basename(path)}`));
  const result = (await run(prepared, {
    filename: path,
    resolveModule: moduleResolver(path),
  })) as { ok: boolean; output: Array<{ type: string; message: string }> };
  applyRunHooks(cfg, { result, filename: path });
  for (const entry of result.output) printEntry(entry);
  process.exitCode = result.ok ? 0 : 1;
}

/**
 * Вставить скомпилированный код в index.html. Метка {main.kuza} — обычный
 * HTML-комментарий/плейсхолдер, поэтому каркас остаётся нормальной страницей.
 */
const GENERATOR_META = `<meta name="generator" content="${NAME} ${VERSION}">`;
const STRONG_MARKERS =
  `<meta name="kuza" content="${NAME} ${VERSION}">\n` +
  `<meta name="kuza-version" content="${VERSION}">`;

/**
 * Маркеры для инструментов, которые определяют стек страницы
 * (Wappalyzer и подобные): meta generator + глобальный объект в JS.
 */
const PAGE_MARKER =
  `<script>window.__KUZA__=window.__KUZA__||{name:${JSON.stringify(NAME)},` +
  `languageVersion:"${VERSION}",cliVersion:"${CLI_VERSION}",framework:"Kuza",` +
  `buildTool:"Kuza",runtime:"Kuza"};</script>`;

/**
 * Wappalyzer ищет tech-сигналы в head и в JS. Обычного `generator` бывает
 * недостаточно, поэтому добавляем явные Kuza-метаданные и data-атрибут.
 */
function withGenerator(html: string): string {
  let out = html;
  if (/<meta\s+name=["']generator["'][^>]*>/i.test(out)) {
    out = out.replace(/<meta\s+name=["']generator["'][^>]*>/i, GENERATOR_META);
  } else if (/<head[^>]*>/i.test(out)) {
    out = out.replace(/<head([^>]*)>/i, `<head$1>\n  ${GENERATOR_META}`);
  } else {
    out = `${GENERATOR_META}\n${out}`;
  }
  if (!/name=["']kuza-version["']/i.test(out)) {
    out = /<head[^>]*>/i.test(out)
      ? out.replace(/<head([^>]*)>/i, `<head$1>\n  ${STRONG_MARKERS}`)
      : `${STRONG_MARKERS}\n${out}`;
  }
  if (/<html[^>]*>/i.test(out) && !/data-kuza=/i.test(out)) {
    out = out.replace(/<html([^>]*)>/i, (_match: string, attrs: string) => `<html${attrs} data-kuza="${VERSION}">`);
  }
  return out;
}

function pageHtml(code: string, dir: string, scriptName: string): string {
  // A literal </script> inside compiled data must not terminate the inline script.
  const safeCode = code.replace(/<\/script/gi, "<\\/script");
  const tag =
    `${PAGE_MARKER}\n<script>\n// ${NAME} ${VERSION}: built from ${scriptName}. ` +
    `Edit the .kuza source, not this file.\n${safeCode}</script>`;
  const shellPath = join(dir, "index.html");

  if (existsSync(shellPath)) {
    const shell = readFileSync(shellPath, "utf8");
    for (const marker of [`{${scriptName}}`, `{main${FILE_EXT}}`, "{kuza}"]) {
      if (shell.includes(marker)) return withGenerator(shell.split(marker).join(tag));
    }
    if (shell.includes("</body>")) return withGenerator(shell.replace("</body>", `${tag}\n</body>`));
    return withGenerator(`${shell}\n${tag}\n`);
  }

  return withGenerator(
    `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n` +
      `<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${NAME}</title>\n` +
      `<script src="https://cdn.tailwindcss.com"></script>\n</head>\n<body>\n${tag}\n</body>\n</html>\n`,
  );
}

const LIVE_RELOAD =
  '<script>(function(){let last=null;async function check(){try{const r=await fetch("/__kuza/reload?path="+encodeURIComponent(location.pathname),{cache:"no-store"});const d=await r.json();if(last!==null&&d.mtime!==last)location.reload();last=d.mtime;}catch(e){}}setInterval(check,700);check();})();</script>';

/** Все страницы проекта: главная + pages/*.kuza. */
function projectPages(dir: string): Map<string, string> {
  const pages = new Map<string, string>();
  for (const name of [`main${FILE_EXT}`, `index${FILE_EXT}`]) {
    const path = join(dir, name);
    if (existsSync(path)) {
      pages.set("/", path);
      break;
    }
  }
  const pagesDir = join(dir, "pages");
  if (existsSync(pagesDir)) {
    for (const name of readdirSync(pagesDir)) {
      if (!name.endsWith(FILE_EXT)) continue;
      const route = name === `index${FILE_EXT}` ? "index" : name.slice(0, -FILE_EXT.length);
      pages.set(`/${route}`, join(pagesDir, name));
    }
  }
  return pages;
}

function projectEntry(dir = process.cwd()): string | undefined {
  return projectPages(dir).get("/");
}

function relativeEntries(dir = process.cwd()): string[] {
  return [...projectPages(dir).entries()].map(([route, path]) => `${route} → ${relative(dir, path)}`);
}

function mtimeOf(path: string): number {
  try {
    return statSync(path).mtimeMs;
  } catch {
    return 0;
  }
}

function isInsideDir(base: string, candidate: string): boolean {
  const rel = relative(base, candidate);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

/** Файл из public/, без выхода за пределы папки и без symlink-побегов. */
function safePublicAsset(dir: string, urlPath: string): string | null {
  const publicDir = resolve(dir, "public");
  const candidate = resolve(publicDir, `.${urlPath}`);
  if (!isInsideDir(publicDir, candidate)) return null;
  try {
    if (!existsSync(publicDir) || !existsSync(candidate)) return null;
    const realPublic = realpathSync(publicDir);
    const realCandidate = realpathSync(candidate);
    if (!isInsideDir(realPublic, realCandidate)) return null;
    return statSync(realCandidate).isFile() ? realCandidate : null;
  } catch {
    return null;
  }
}

/** Версия проекта для live reload: любая страница или файл public/. */
function projectMtime(dir: string, pages: Map<string, string>): number {
  let latest = 0;
  for (const path of pages.values()) latest = Math.max(latest, mtimeOf(path));
  const walk = (folder: string): void => {
    let names: string[];
    try {
      names = readdirSync(folder);
    } catch {
      return;
    }
    for (const name of names) {
      const path = join(folder, name);
      try {
        const info = statSync(path);
        if (info.isDirectory()) walk(path);
        else latest = Math.max(latest, info.mtimeMs);
      } catch {
        /* файл исчез во время обхода — не ошибка */
      }
    }
  };
  walk(resolve(dir, "public"));
  return latest;
}

async function startDevServer(file: string | undefined, portArg?: string, withServer = false): Promise<void> {
  const dir = file ? dirname(resolve(file)) : process.cwd();
  const pages = projectPages(dir);
  const cfg = await config();
  const port = Number(portArg ?? process.env.PORT ?? 5173);
  const apiPort = Number(process.env.API_PORT ?? 3000);
  const backend = withServer
    ? spawn(process.execPath, [fileURLToPath(import.meta.url), "serve", "server.kuza"], {
        cwd: dir, stdio: "inherit", env: { ...process.env, PORT: String(apiPort) },
      })
    : undefined;
  if (backend) {
    const stopBackend = () => backend.kill();
    process.once("exit", stopBackend);
    process.once("SIGINT", () => { stopBackend(); process.exit(0); });
    process.once("SIGTERM", () => { stopBackend(); process.exit(0); });
    backend.on("error", (error) => console.error("Backend failed:", error.message));
    // The browser may request the counter as soon as the dev server opens.
    // Wait for the API listener before accepting browser requests.
    let ready = false;
    for (let attempt = 0; attempt < 100 && backend.exitCode === null; attempt++) {
      ready = await new Promise<boolean>((done) => {
        const probe = httpRequest({ hostname: "127.0.0.1", port: apiPort, path: "/health", timeout: 500 }, (res) => {
          res.resume();
          done(true);
        });
        probe.on("error", () => done(false));
        probe.on("timeout", () => { probe.destroy(); done(false); });
        probe.end();
      });
      if (ready) break;
      await new Promise((done) => setTimeout(done, 100));
    }
    if (!ready) {
      backend.kill();
      throw new Error(`Backend did not start on port ${apiPort}. Check server.kuza or set API_PORT.`);
    }
  }

  const server = createServer((request, response) => {
    try {
      const rawPath = (request.url || "/").split("?")[0] || "/";
      let urlPath: string;
      try {
        urlPath = decodeURIComponent(rawPath);
      } catch {
        response.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
        response.end("Bad request");
        return;
      }

      if (withServer && urlPath.startsWith("/api/")) {
        const proxy = httpRequest({
          hostname: "127.0.0.1", port: apiPort, path: request.url,
          method: request.method, headers: request.headers,
        }, (upstream) => {
          response.writeHead(upstream.statusCode ?? 502, upstream.headers);
          upstream.pipe(response);
        });
        proxy.on("error", () => {
          if (!response.headersSent) response.writeHead(503, { "content-type": "application/json" });
          response.end(JSON.stringify({ error: "Backend unavailable" }));
        });
        request.pipe(proxy);
        return;
      }

      if (urlPath === "/__kuza/reload") {
        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
        });
        response.end(JSON.stringify({ mtime: projectMtime(dir, pages) }));
        return;
      }

      const pageKey = urlPath.replace(/\.html$/, "");
      const sourcePath = pages.get(pageKey) ?? (pageKey === "/" ? pages.get("/") : undefined);
      if (sourcePath) {
        const source = readFileSync(sourcePath, "utf8");
        const compiled = compileSource(source, sourcePath, cfg);
        if (!compiled.ok) {
          response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
          response.end(formatDiagnostic(compiled.errors[0]!, source));
          return;
        }
        const html = pageHtml(compiled.code, dir, basename(sourcePath)).replace(
          "</body>",
          `${LIVE_RELOAD}\n</body>`,
        );
        response.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        });
        response.end(html);
        return;
      }

      // В dev-режиме отдаём только static-ассеты из public/.
      // Исходники .kuza, .env и kuza.config.js наружу не отдаются.
      const asset = safePublicAsset(dir, urlPath);
      if (asset) {
        response.writeHead(200, {
          "content-type": MIME[extname(asset)] ?? "application/octet-stream",
        });
        response.end(readFileSync(asset));
        return;
      }

      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found");
    } catch {
      if (!response.headersSent) {
        response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      }
      response.end("Internal server error");
    }
  });

  server.listen(port, "127.0.0.1", () => {
    console.log(success(`Kuza dev server: http://localhost:${port}`));
    console.log(dim("Pages: " + relativeEntries(dir).join(", ")));
    console.log(dim("Edit a .kuza file — the browser reloads automatically. Ctrl+C to stop."));
  });
}

function buildFile(
  file: string,
  web: boolean,
  cfg: LoadedConfig,
  outputFile?: string,
  lib = false,
): void {
  const path = resolve(file);
  if (!existsSync(path)) {
    fail(`${t("fileNotFound")}: ${file}`);
    return;
  }

  const source = readFileSync(path, "utf8");
  const compiled = lib
    ? compile(applyCompileHooks(cfg, { source, filename: path }), {
        mode: "module",
        filename: path,
        resolveModule: moduleResolver(path),
      })
    : compileSource(source, path, cfg);
  if (!compiled.ok) {
    console.error(danger(`${t("compileError")}: ${basename(path)}`));
    console.error(danger(formatDiagnostic(compiled.errors[0]!, source)));
    process.exitCode = 1;
    return;
  }

  const base = path.slice(0, path.length - extname(path).length);
  const outPath = outputFile ?? (web && !lib ? `${base}.html` : `${base}.js`);
  mkdirSync(dirname(outPath), { recursive: true });
  const code = applyBuildHooks(cfg, { code: compiled.code, filename: path, output: outPath });

  if (web && !lib) {
    const page = pageHtml(code, dirname(path), basename(path));
    writeFileSync(outPath, page, "utf8");
    console.log(success(`✓ ${t("built")} ${outPath}`));
    console.log(dim(`${t("openInBrowser")}: `) + code2(`"${relative(process.cwd(), outPath)}"`));
    return;
  }

  writeFileSync(outPath, code, "utf8");
  console.log(success(`✓ ${t("built")} ${outPath}`));
  if (lib) {
    console.log(
      dim("Import it anywhere: ") +
        code2(`import { yourFunction } from "./${basename(outPath)}"`),
    );
    return;
  }
  console.log(dim(`${t("runWithNode")}: `) + code2(`node "${relative(process.cwd(), outPath)}"`));
}

function code2(value: string): string {
  return code(value);
}

function copyDir(from: string, to: string): void {
  if (!existsSync(from)) return;
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from)) {
    const source = join(from, entry);
    const target = join(to, entry);
    if (statSync(source).isDirectory()) copyDir(source, target);
    else copyFileSync(source, target);
  }
}

async function buildProject(): Promise<void> {
  const dir = process.cwd();
  const cfg = await config();
  const pages = projectPages(dir);
  if (pages.size === 0) {
    fail(`Could not find main${FILE_EXT}. Run kuza new.`);
    return;
  }

  const dist = join(dir, "dist");
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });

  for (const [route, sourcePath] of pages) {
    const source = readFileSync(sourcePath, "utf8");
    const compiled = compileSource(source, sourcePath, cfg);
    if (!compiled.ok) {
      console.error(danger(`${t("compileError")}: ${relative(dir, sourcePath)}`));
      console.error(danger(formatDiagnostic(compiled.errors[0]!, source)));
      process.exitCode = 1;
      return;
    }
    const output = route === "/" ? join(dist, "index.html") : join(dist, route, "index.html");
    mkdirSync(dirname(output), { recursive: true });
    const js = applyBuildHooks(cfg, {
      code: compiled.code,
      filename: sourcePath,
      output,
    });
    writeFileSync(output, pageHtml(js, dir, basename(sourcePath)), "utf8");
    console.log(success(`✓ ${output}`));
  }

  // public/ содержит ассеты и справочник (public/docs.html).
  copyDir(join(dir, "public"), dist);
  console.log(dim("Done. Open dist/index.html or run kuza start."));
}

function watchProject(file: string, web: boolean, cfg: LoadedConfig): void {
  const path = resolve(file);
  if (!existsSync(path)) {
    fail(`${t("fileNotFound")}: ${file}`);
    return;
  }

  const rebuild = (): void => {
    process.exitCode = 0;
    buildFile(file, web, cfg);
  };

  rebuild();
  watchFile(path, { interval: 400 }, (current, previous) => {
    if (current.mtimeMs === previous.mtimeMs) return;
    console.log(dim(`↻ ${t("watchChanged")}`));
    rebuild();
  });
  console.log(dim(t("watching")));
}

const CHECK_SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  ".git",
  ".next",
  "build",
  ".cache",
  ".vscode",
  ".kuza",
]);

async function checkProject(): Promise<void> {
  const dir = process.cwd();
  const cfg = await config();
  const files: string[] = [];
  const collect = (folder: string): void => {
    let entries: string[];
    try {
      entries = readdirSync(folder);
    } catch {
      return;
    }
    for (const name of entries) {
      const path = join(folder, name);
      let info;
      try {
        info = statSync(path);
      } catch {
        continue;
      }
      if (info.isDirectory()) {
        if (CHECK_SKIP_DIRS.has(name) || name.startsWith(".")) continue;
        collect(path);
      } else if (name.endsWith(FILE_EXT)) {
        files.push(path);
      }
    }
  };
  collect(dir);
  const targets = [...new Set(files)].sort();
  if (targets.length === 0) targets.push(...projectPages(dir).values());
  let errors = 0;
  for (const path of targets) {
    const source = readFileSync(path, "utf8");
    const result = compileSource(source, path, cfg, false);
    if (result.ok) {
      console.log(success(`✓ ${relative(dir, path)}`));
    } else {
      errors++;
      console.error(danger(`✕ ${relative(dir, path)}`));
      console.error(danger(formatDiagnostic(result.errors[0]!, source)));
    }
  }
  console.log(errors === 0 ? success("✓ Everything compiles") : danger(`Errors: ${errors}`));
  if (errors > 0) process.exitCode = 1;
}

async function serveCommand(file: string): Promise<void> {
  const path = resolve(file);
  if (!existsSync(path)) {
    fail(`${t("fileNotFound")}: ${file}`);
    return;
  }
  const cfg = await config();
  const source = readFileSync(path, "utf8");
  const prepared = applyCompileHooks(cfg, { source, filename: path });
  const compiled = compilePrepared(prepared, path);
  if (!compiled.ok) {
    console.error(danger(formatDiagnostic(compiled.errors[0]!, source)));
    process.exitCode = 1;
    return;
  }
  const result = await run(prepared, {
    filename: path,
    resolveModule: moduleResolver(path),
    liveConsole: true,
  });
  for (const entry of result.output) printEntry(entry);
  applyRunHooks(cfg, { result, filename: path });
  // Даём динамическому import("node:http") момент на запуск слушателя.
  await new Promise<void>((done) => setTimeout(done, 100));
}

/** Обновить kuza-lang в текущем проекте до последней версии из npm. */
function upgradeCommand(): void {
  const pkgPath = join(process.cwd(), "package.json");
  if (!existsSync(pkgPath)) {
    fail("No package.json here — run this inside a Kuza project.");
    return;
  }
  console.log(dim("Installing kuza-lang@latest in this project…"));
  const result = spawnSync('npm install kuza-lang@latest --save --no-audit --no-fund', {
    cwd: process.cwd(),
    stdio: "inherit",
    shell: true,
  });
  if (result.status !== 0) {
    fail("npm install failed — nothing was changed.");
    return;
  }
  console.log(success("✓ Updated.") + dim(" Restart `npm run dev` and run `kuza check`."));
}

interface ParsedCliArgs {
  positionals: string[];
  values: Record<string, string[]>;
  flags: Set<string>;
}

const VALUE_FLAGS = new Set([
  "--mode",
  "--integration",
  "--integrations",
  "--with",
  "--without",
  "--dir",
  "--name",
  "--target",
  "--search",
  "--category",
  "--status",
  "--apply",
  "--out",
  "--package",
]);

function parseCliArgs(args: string[]): ParsedCliArgs {
  const positionals: string[] = [];
  const values: Record<string, string[]> = {};
  const flags = new Set<string>();
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]!;
    if (arg === "-h") {
      flags.add(arg);
      continue;
    }
    if (!arg.startsWith("--")) {
      positionals.push(arg);
      continue;
    }
    const equal = arg.indexOf("=");
    const name = equal >= 0 ? arg.slice(0, equal) : arg;
    if (VALUE_FLAGS.has(name)) {
      let value: string | undefined;
      if (equal >= 0) value = arg.slice(equal + 1);
      else {
        const next = args[index + 1];
        if (next !== undefined && !next.startsWith("--")) {
          value = next;
          index++;
        }
      }
      if (value !== undefined) {
        (values[name] ??= []).push(value);
      }
    } else if (equal >= 0) {
      flags.add(name);
    } else {
      flags.add(arg);
    }
  }
  return { positionals, values, flags };
}

function listFlag(parsed: ParsedCliArgs, ...names: string[]): string[] {
  const values: string[] = [];
  for (const name of names) {
    for (const raw of parsed.values[name] ?? []) {
      for (const item of raw.split(",")) {
        const value = item.trim();
        if (value) values.push(value);
      }
    }
  }
  return values;
}

function printInstallReport(report: InstallReport, asJson: boolean): void {
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatInstallReport(report));
    if (!report.ok) console.error(danger(report.message ?? "Install failed"));
  }
  if (!report.ok) process.exitCode = 1;
}

async function runInstallCli(args: string[], jsonFlag = false): Promise<void> {
  const parsed = parseCliArgs(args);
  if (parsed.flags.has("--help") || parsed.flags.has("-h")) {
    newHelp();
    return;
  }
  if (parsed.flags.has("--list-targets")) {
    console.log(bold("Development targets"));
    for (const line of targetLines()) console.log("  " + line);
    console.log("  custom     Pick individual modules with --with");
    return;
  }

  const devTarget = parsed.values["--target"]?.[0];
  const dir =
    parsed.positionals[0] ??
    parsed.values["--name"]?.[0] ??
    parsed.values["--dir"]?.[0];
  const mode = parsed.values["--mode"]?.[0] ?? (parsed.flags.has("--script") ? "script" : undefined);

  const wantsInteractive =
    parsed.flags.has("--interactive") ||
    (args.length === 0 &&
      Boolean(process.stdin.isTTY) &&
      Boolean(process.stdout.isTTY) &&
      !parsed.flags.has("--json"));

  let wizard: NewWizardResult | null = null;
  if (wantsInteractive) {
    wizard = await runNewWizard();
    if (!wizard) return;
  }

  const report = installProject(wizard ? wizard.dir : dir, {
    mode: wizard ? undefined : mode,
    target: wizard ? wizard.target : devTarget,
    with: wizard?.with ?? (wizard ? undefined : listFlag(parsed, "--with")),
    integrations: wizard ? wizard.integrations : listFlag(parsed, "--integration", "--integrations"),
    without: wizard ? undefined : listFlag(parsed, "--without"),
    scriptOnly: parsed.flags.has("--script"),
    force: parsed.flags.has("--force"),
    dryRun: parsed.flags.has("--dry-run"),
    allowRoot: parsed.flags.has("--allow-root"),
  });
  printInstallReport(report, jsonFlag || parsed.flags.has("--json"));
}

function integrationsCommand(args: string[]): void {
  const parsed = parseCliArgs(args);
  const asJson = parsed.flags.has("--json");
  const query = (parsed.values["--search"]?.[0] ?? parsed.positionals.join(" ")).trim();
  const status = parsed.values["--status"]?.[0];
  const category = parsed.values["--category"]?.[0];
  const installedOnly = parsed.flags.has("--installed");
  const hasFilters = Boolean(query || status || category || installedOnly);

  if (hasFilters) {
    const items = searchIntegrations(
      {
        ...(query ? { query } : {}),
        ...(status ? { status } : {}),
        ...(category ? { category } : {}),
        ...(installedOnly ? { installed: true } : {}),
      },
      process.cwd(),
    );
    if (asJson) {
      console.log(JSON.stringify({ query, status, category, count: items.length, items }, null, 2));
      return;
    }
    console.log(
      bold(`Integrations (${items.length})`) +
        dim(` search=${query || "*"} status=${status ?? "*"} category=${category ?? "*"}`),
    );
    for (const item of items) {
      const installed = item.installedVersion ? ` installed@${item.installedVersion}` : "";
      console.log(
        `  ${primary(item.id.padEnd(20))} ${item.status.padEnd(9)} ${item.category.padEnd(15)} ${item.packageName}${installed}`,
      );
      console.log(dim(`                     ${item.summary}`));
    }
    return;
  }

  const verified = VERIFIED_INTEGRATIONS.slice().sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
  const roadmap = ROADMAP_INTEGRATIONS.slice().sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
  if (asJson) {
    console.log(
      JSON.stringify(
        {
          verified: verified.map(integrationSummary),
          roadmap: roadmap.map(integrationSummary),
        },
        null,
        2,
      ),
    );
    return;
  }
  console.log(bold("Verified integrations") + dim(" — implemented and tested with real packages:"));
  for (const item of verified) {
    const installed = installedPackageVersion(process.cwd(), item.packageName);
    console.log(
      `  ${primary(item.id.padEnd(14))} ${item.category.padEnd(15)} ${item.packageName}@${item.testedWith ?? "?"}  ${integrationSummary(item).summary}` +
        (installed ? dim(`  [installed ${installed}]`) : ""),
    );
    console.log(dim(`                 install: kuza integrate ${item.id}   docs: ${item.docs}`));
  }
  console.log("");
  console.log(bold("Catalog / roadmap") + dim(" — not verified yet; `kuza integrate` refuses these until tested:"));
  for (const item of roadmap) {
    console.log(
      `  ${item.id.padEnd(20)} ${item.status.padEnd(9)} ${item.category.padEnd(15)} ${integrationSummary(item).summary}`,
    );
  }
  console.log("");
  console.log(dim("Statuses: verified = tested; candidate = approach evaluated, not implemented; planned = roadmap only."));
  console.log(dim("Search: kuza integrations --search <text> --status verified --category data --json"));
}

function inspectCommand(args: string[]): void {
  const parsed = parseCliArgs(args);
  const asJson = parsed.flags.has("--json");
  const id = parsed.positionals[0];
  const dir = parsed.values["--dir"]?.[0] ?? process.cwd();
  if (!id) {
    const report = checkProjectIntegrations(dir);
    if (asJson) {
      console.log(JSON.stringify(report, null, 2));
      return;
    }
    console.log(bold("Project integration diagnostics") + dim(` — ${dir}`));
    if (report.integrations.length === 0) console.log(dim("  No verified integration packages declared or installed."));
    for (const item of report.integrations) {
      console.log(
        `  ${item.id.padEnd(20)} ${item.status.padEnd(15)} ${item.packageName}@${item.installedVersion ?? "not installed"}`,
      );
    }
    for (const recommendation of report.recommendations) console.log(dim("  • " + recommendation));
    console.log(dim(`  runtime: node=${report.runtime.node} browser=${report.runtime.browser} fetch=${report.runtime.fetch}`));
    return;
  }
  const definition = findIntegrationForCli(id);
  if (!definition) {
    fail(`Unknown integration: ${id}. Search with: kuza integrations --search ${id}`);
    return;
  }
  const report = inspectIntegration(definition, dir);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  const item = report.integration;
  console.log(bold(`${item.name} (${item.id})`) + dim(` — ${item.status}, ${item.category}`));
  console.log(`  package:   ${item.packageName} (tested ${item.testedWith ?? "?"}, range ${item.versionRange ?? "?"})`);
  console.log(`  installed: ${report.installedVersion ?? "not installed"}${report.declaredRange ? ` (declared ${report.declaredRange} in ${report.declaredIn})` : ""}`);
  console.log(`  docs:      ${item.docs ?? "—"}${report.docsExists ? "" : " (not found in this project; see repository docs)"}`);
  console.log(`  summary:   ${item.summary}`);
  for (const issue of report.issues) console.log(danger("  ! " + issue));
  for (const recommendation of report.recommendations) console.log(dim("  • " + recommendation));
  for (const limitation of item.limitations ?? []) console.log(dim("  limitation: " + limitation));
  console.log(dim(`  runtime: node=${report.runtime.node} browser=${report.runtime.browser} fetch=${report.runtime.fetch}`));
  if (item.status === "verified") console.log(dim(`  install: kuza integrate ${item.id}`));
}

async function adaptersCommand(args: string[]): Promise<void> {
  const parsed = parseCliArgs(args);
  const asJson = parsed.flags.has("--json");
  const dir = parsed.values["--dir"]?.[0] ?? process.cwd();
  const list = await discoverAdapters(dir);
  const applyTarget =
    parsed.values["--apply"]?.[0] ??
    (parsed.positionals[0] === "apply" ? parsed.positionals[1] : undefined);

  if (applyTarget) {
    const found = list.filter(
      (entry) => entry.valid && entry.adapter && (applyTarget === "all" || entry.adapter.id === applyTarget),
    );
    if (found.length === 0) {
      fail(`Adapter not found or invalid: ${applyTarget}`);
      return;
    }
    const results = [];
    for (const entry of found) {
      if (entry.conflicts.length > 0) {
        results.push({
          ok: false,
          adapterId: entry.adapter!.id,
          created: [],
          skipped: [],
          errors: entry.conflicts,
          dryRun: parsed.flags.has("--dry-run"),
          message: "Adapter conflict: apply stopped.",
        });
        continue;
      }
      // Проблемы зависимостей показываются диагностикой, но не блокируют
      // применение: файлы адаптера могут быть самодостаточными.
      for (const issue of entry.dependencyIssues) {
        if (!asJson) {
          console.log(
            issue.severity === "error"
              ? danger(`  dependency ${issue.path}: ${issue.message}`)
              : warning(`  dependency ${issue.path}: ${issue.message}`),
          );
        }
      }
      results.push(
        await applyAdapter(entry.adapter!, dir, {
          force: parsed.flags.has("--force"),
          dryRun: parsed.flags.has("--dry-run"),
        }),
      );
    }
    if (asJson) {
      console.log(JSON.stringify({ adapters: results }, null, 2));
    } else {
      for (const result of results) {
        const icon = result.ok ? success("✓") : danger("✗");
        console.log(`${icon} ${result.adapterId ?? "adapter"}: ${result.message ?? ""}`);
        for (const file of result.created) console.log(dim(`  ${result.dryRun ? "would create" : "created"} ${file}`));
        for (const file of result.skipped) console.log(dim(`  skipped existing ${file}`));
        for (const error of result.errors) console.error(danger("  " + error));
      }
    }
    if (results.some((result) => !result.ok)) process.exitCode = 1;
    return;
  }

  if (asJson) {
    console.log(
      JSON.stringify(
        {
          projectDir: dir,
          count: list.length,
          lifecycle: [...ADAPTER_LIFECYCLE],
          adapters: list.map((entry) => ({
            source: entry.source,
            valid: entry.valid,
            adapter: entry.adapter
              ? {
                  id: entry.adapter.id,
                  name: entry.adapter.name,
                  version: entry.adapter.version,
                  package: entry.adapter.package,
                  compatibility: entry.adapter.compatibility,
                  docs: entry.adapter.docs,
                }
              : undefined,
            compatibility: entry.compatibility
              ? {
                  compatible: entry.compatibility.compatible,
                  issues: entry.compatibility.issues,
                  runtime: entry.compatibility.runtime,
                }
              : undefined,
            dependencyIssues: entry.dependencyIssues,
            conflicts: entry.conflicts,
            errors: entry.errors,
            warnings: entry.warnings,
          })),
        },
        null,
        2,
      ),
    );
    return;
  }
  console.log(bold("Kuza adapters") + dim(` — discovered ${list.length} in ${dir}`));
  if (list.length === 0) {
    console.log(dim("  No adapters found. Add kuza.adapters.json, kuza.adapters.mjs, adapters/*.adapter.json,"));
    console.log(dim("  package.json#kuza.adapters or KUZA_ADAPTERS=<path>."));
    return;
  }
  for (const entry of list) {
    const adapter = entry.adapter;
    const compatibility = entry.compatibility;
    const state = entry.valid
      ? compatibility?.compatible
        ? success("compatible")
        : warning("incompatible")
      : danger("invalid");
    console.log(
      `  ${(adapter?.id ?? "?").padEnd(22)} ${(adapter?.version ?? "?").padEnd(9)} ${state}  ${entry.source}`,
    );
    if (adapter) {
      console.log(dim(`    ${adapter.name}: ${adapter.package.name} (${adapter.compatibility.level})`));
    }
    for (const issue of entry.errors) console.error(danger(`    ${issue.path}: ${issue.message}`));
    for (const issue of compatibility?.issues ?? []) {
      if (issue.severity === "error") console.error(danger(`    ${issue.path}: ${issue.message}`));
      else console.log(warning(`    ${issue.path}: ${issue.message}`));
    }
    for (const issue of entry.dependencyIssues) {
      if (issue.severity === "error") console.error(danger(`    dependency ${issue.path}: ${issue.message}`));
      else console.log(warning(`    dependency ${issue.path}: ${issue.message}`));
    }
    for (const conflict of entry.conflicts) console.error(danger(`    conflict: ${conflict}`));
  }
  console.log(dim("Apply: kuza adapters --apply <id> [--dry-run] [--force]"));
}

function typesCommand(args: string[]): void {
  const parsed = parseCliArgs(args);
  if (parsed.flags.has("--help") || parsed.flags.has("-h")) {
    typesHelp();
    return;
  }
  const asJson = parsed.flags.has("--json");
  const packageSpec = parsed.values["--package"]?.[0];
  const dir = parsed.values["--dir"]?.[0] ?? process.cwd();

  if (packageSpec) {
    const manifest = readPackageManifest(dir, packageSpec.split("/").slice(0, packageSpec.startsWith("@") ? 2 : 1).join("/"));
    if (!manifest) {
      fail(`Package is not installed in ${dir}: ${packageSpec}`);
      return;
    }
    const diagnosis = diagnoseTypesEntry(manifest, packageSpec, {
      readPackage: (name) => readPackageManifest(dir, name),
    });
    const source = diagnosis.entry
      ? readDeclarationsFile(dir, diagnosis.typesPackage ?? diagnosis.packageName, diagnosis.entry.target)
      : null;
    const summary = source ? analyzeDts(source, diagnosis.entry?.target) : null;
    const diagnostics = source ? validateDeclarations(source) : [];
    if (asJson) {
      console.log(JSON.stringify({ diagnosis, summary, diagnostics }, null, 2));
    } else {
      console.log(bold(`Types for ${packageSpec}`) + dim(` — ${diagnosis.message}`));
      for (const attempt of diagnosis.attempts) console.log(dim(`  try: ${attempt}`));
      if (summary) {
        console.log(`  exports: ${summary.exports.length}`);
        console.log(`  generics=${summary.features.generics} unions=${summary.features.unions} intersections=${summary.features.intersections}`);
        console.log(`  mapped=${summary.features.mappedTypes} conditional=${summary.features.conditionalTypes} template=${summary.features.templateLiteralTypes}`);
        console.log(`  optional=${summary.features.optionalProperties} index=${summary.features.indexSignatures} call=${summary.features.callSignatures} overloads=${summary.features.overloads}`);
        console.log(`  modules: ${summary.features.moduleDeclarations.join(", ") || "—"}`);
        console.log(`  reexports: ${summary.features.reexports.join(", ") || "—"}`);
        for (const item of summary.exports.slice(0, 20)) {
          console.log(`  ${item.kind.padEnd(10)} ${item.signature}`);
        }
        for (const diagnostic of diagnostics) {
          console.log(`${diagnostic.severity === "error" ? danger("  ✗ ") : warning("  ! ")}${diagnostic.message}`);
        }
      }
    }
    if (!diagnosis.typesAvailable || (summary && summary.errors.length > 0)) process.exitCode = 1;
    return;
  }

  const target = parsed.positionals[0];
  if (!target) {
    fail("Specify a Kuza file: kuza types main.kuza [--out dist/types] [--json]");
    return;
  }
  const file = resolve(process.cwd(), target);
  if (!existsSync(file)) {
    fail(`File not found: ${target}`);
    return;
  }
  const result = generateDeclarations(readFileSync(file, "utf8"), { filename: target });
  if (!result.ok) {
    fail(`Cannot generate declarations: ${result.error?.message ?? "unknown error"}`);
    return;
  }
  const outDir = parsed.values["--out"]?.[0];
  const outFile = outDir
    ? resolve(process.cwd(), outDir, basename(file).replace(/\.kuza$/i, ".d.ts"))
    : file.replace(/\.kuza$/i, ".d.ts");
  const printOnly = parsed.flags.has("--stdout");
  if (!printOnly) {
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(outFile, result.code, "utf8");
  }
  if (asJson) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          file: printOnly ? null : relative(process.cwd(), outFile),
          declarations: result.declarations,
          diagnostics: result.diagnostics,
          code: printOnly ? result.code : undefined,
        },
        null,
        2,
      ),
    );
    return;
  }
  if (printOnly) {
    console.log(result.code);
    return;
  }
  console.log(success(`✓ Generated ${relative(process.cwd(), outFile)} (${result.declarations.length} declarations)`));
  const anyCount = result.diagnostics?.filter((item) => item.message.includes("any")).length ?? 0;
  if (anyCount > 0) console.log(warning(`  ${anyCount} types were not inferred (any) — see --json diagnostics.`));
  console.log(dim("Use it from TypeScript: import { ... } from \"./module\"; (build the JS with kuza build --lib)."));
}

function integrateCommand(args: string[]): void {
  const parsed = parseCliArgs(args);
  if (parsed.flags.has("--help") || parsed.flags.has("-h")) {
    integrateHelp();
    return;
  }
  const id = parsed.positionals[0];
  if (!id) {
    fail("Specify an integration: kuza integrate zod (list: kuza integrations)");
    return;
  }
  const target = parsed.positionals[1] ?? parsed.values["--dir"]?.[0] ?? parsed.values["--target"]?.[0];
  if (parsed.flags.has("--check")) {
    const definition = findIntegrationForCli(id);
    if (!definition) {
      fail(`Unknown integration: ${id}. Search with: kuza integrations --search ${id}`);
      return;
    }
    const report = inspectIntegration(definition, target ?? process.cwd());
    if (parsed.flags.has("--json")) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(bold(`Preflight: ${definition.id}`) + dim(` — ${definition.status}`));
      console.log(`  package:   ${definition.packageName} (${definition.versionRange ?? "?"}; tested ${definition.testedWith ?? "?"})`);
      console.log(`  installed: ${report.installedVersion ?? "not installed"}`);
      for (const issue of report.issues) console.log(warning("  ! " + issue));
      for (const recommendation of report.recommendations) console.log(dim("  • " + recommendation));
      if (definition.status === "verified") console.log(dim(`  ready: kuza integrate ${definition.id}`));
    }
    return;
  }
  const report = installProject(target, {
    mode: "integration",
    integrations: [id],
    force: parsed.flags.has("--force"),
    dryRun: parsed.flags.has("--dry-run"),
    allowRoot: parsed.flags.has("--allow-root"),
  });
  printInstallReport(report, parsed.flags.has("--json"));
}

function removeCommand(args: string[]): void {
  const parsed = parseCliArgs(args);
  if (parsed.flags.has("--help") || parsed.flags.has("-h")) {
    removeHelp();
    return;
  }
  const target = parsed.positionals[0] ?? parsed.values["--dir"]?.[0];
  const report = uninstallProject(target, { dryRun: parsed.flags.has("--dry-run") });
  if (parsed.flags.has("--json")) {
    console.log(JSON.stringify(report, null, 2));
  } else if (!report.ok) {
    console.error(danger(report.message ?? "Remove failed"));
  } else if (report.removedDependency) {
    console.log(
      success(`✓ Removed ${report.removedDependency} from ${report.removedFrom}.`) +
        (report.dryRun ? dim(" (dry run)") : ""),
    );
    for (const step of report.nextSteps) console.log(dim("• " + step));
  } else {
    console.log(dim(report.message ?? "Nothing to remove."));
  }
  if (!report.ok) process.exitCode = 1;
}

async function main(): Promise<void> {
  const [rawFirst, ...rest] = argv;
  const first = rawFirst ? (ALIASES[rawFirst] ?? rawFirst) : undefined;

  if (!first || first === "repl") {
    printBanner();
    await startRepl();
    return;
  }

  if (first === "--version" || first === "-v" || first === "version") {
    console.log(`${NAME} ${CLI_VERSION} (core ${VERSION})`);
    const pkgPath = join(process.cwd(), "package.json");
    if (existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
          dependencies?: Record<string, string>;
        };
        const dependency = pkg.dependencies?.["kuza-lang"];
        if (dependency) console.log(dim(`project: kuza-lang ${dependency}`));
      } catch {
        /* package.json без зависимостей — не ошибка */
      }
    }
    return;
  }

  if (first === "--help" || first === "-h" || first === "help") {
    usage();
    return;
  }

  if (first === "new" || first === "create" || first === "init") {
    await runInstallCli(rest);
    return;
  }
  if (first === "android") {
    androidCommand(rest[0]);
    return;
  }

  if (first === "integrations") {
    integrationsCommand(rest);
    return;
  }

  if (first === "integrate" || first === "add") {
    integrateCommand(rest);
    return;
  }

  if (first === "inspect" || first === "diagnose") {
    inspectCommand(rest);
    return;
  }

  if (first === "adapters" || first === "adapter") {
    await adaptersCommand(rest);
    return;
  }

  if (first === "types" || first === "dts") {
    typesCommand(rest);
    return;
  }

  if (first === "remove" || first === "uninstall") {
    removeCommand(rest);
    return;
  }

  if (first === "start" || first === "dev") {
    const target = rest.find((arg) => !arg.startsWith("--") && !arg.startsWith("--port="));
    const portArg = rest.find((arg) => arg.startsWith("--port="))?.slice("--port=".length);
    const file = target ?? projectEntry();
    if (!file && !target) return fail(`Could not find main${FILE_EXT}. Run kuza new.`);
    await startDevServer(file, portArg, rest.includes("--with-server"));
    return;
  }

  if (first === "build") {
    const target = rest.find((arg) => !arg.startsWith("--"));
    if (!target) {
      await buildProject();
      return;
    }
    await buildFile(target, rest.includes("--web"), await config(), undefined, rest.includes("--lib"));
    return;
  }

  if (first === "check") {
    await checkProject();
    return;
  }

  if (first === "serve") {
    const target = rest.find((arg) => !arg.startsWith("--")) || projectEntry();
    if (!target) return fail(`Specify a server file: kuza serve server${FILE_EXT}`);
    await serveCommand(target);
    return;
  }

  if (first === "ai" || first === "ask") {
    if (rest.includes("--doctor")) {
      aiDoctorCommand();
      return;
    }
    const files: string[] = [];
    const words: string[] = [];
    for (let index = 0; index < rest.length; index++) {
      const arg = rest[index]!;
      if (arg === "--file" || arg === "-f") {
        const next = rest[++index];
        if (next) files.push(next);
      } else if (arg === "--mode" || arg === "--model") {
        index++;
      } else if (!arg.startsWith("--")) {
        words.push(arg);
      }
    }
    if (words.length === 0) {
      fail('Ask something: kuza ai "explain main.kuza"');
      return;
    }
    const question = words.join(" ");
    // Единый вход: если просят изменить проект — запускаем агента.
    if (classifyIntent(question) === "edit") {
      await runAgentTask(question, {
        yes: rest.includes("--yes") || rest.includes("-y"),
        mode: flagValue(rest, "--mode"),
        model: flagValue(rest, "--model"),
      });
      return;
    }
    await runAiQuestion(question, files);
    return;
  }

  if (first === "doctor") {
    doctorCommand();
    return;
  }

  if (first === "welcome") {
    const path = fileURLToPath(new URL("../templates/welcome/index.html", import.meta.url));
    if (!existsSync(path)) return fail("Welcome page is missing. Reinstall kuza-lang or run npm run site in the repository.");
    openInBrowser(path);
    console.log("Kuza welcome page: " + path);
    return;
  }

  if (first === "docs") {
    const folder = join(process.cwd(), "public");
    const path = join(folder, "docs.html");
    if (!existsSync(path)) {
      mkdirSync(folder, { recursive: true });
      writeFileSync(path, docsHtml(), "utf8");
      console.log(success("Created public/docs.html"));
    }
    openInBrowser(path);
    console.log(dim("Opened the docs in your browser: ") + relative(process.cwd(), path));
    return;
  }

  if (first === "agent" || first === "do") {
    if (rest.includes("--doctor")) {
      aiDoctorCommand();
      return;
    }
    const taskWords: string[] = [];
    for (let index = 0; index < rest.length; index++) {
      const arg = rest[index]!;
      if (arg === "--mode" || arg === "--model") {
        index++;
        continue;
      }
      if (!arg.startsWith("--") && arg !== "-y") taskWords.push(arg);
    }
    const task = taskWords.join(" ");
    const init = rest.includes("--init");
    const printPrompt = rest.includes("--print-prompt");
    if (!task && !init && !printPrompt) {
      fail('Describe a task: kuza agent "add a pricing section to main.kuza"');
      return;
    }
    await runAgentTask(task, {
      yes: rest.includes("--yes") || rest.includes("-y"),
      init,
      printPrompt,
      mode: flagValue(rest, "--mode"),
      model: flagValue(rest, "--model"),
    });
    return;
  }

  if (first === "upgrade") {
    upgradeCommand();
    return;
  }

  if (first === "run") {
    if (!rest[0]) {
      fail(`Specify a file: ${NAME.toLowerCase()} run main${FILE_EXT}`);
      return;
    }
    await runFile(rest[0]);
    return;
  }

  if (first === "watch") {
    const web = rest.includes("--web");
    const target = rest.find((arg) => !arg.startsWith("--"));
    if (!target) {
      fail(`Specify a file: ${NAME.toLowerCase()} watch main${FILE_EXT}`);
      return;
    }
    watchProject(target, web, await config());
    return;
  }

  if (first.endsWith(FILE_EXT)) {
    await runFile(first);
    return;
  }

  fail(`${t("unknownCommand")}: ${first}. Try "${NAME.toLowerCase()} help"`);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(danger(`💥 ${message}`));
  process.exitCode = 1;
});
