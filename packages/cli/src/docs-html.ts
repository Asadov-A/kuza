/**
 * Generates the local documentation page opened by `kuza docs` and published
 * as site/docs.html.
 *
 * The file is self-contained: styles, script, search index and every command,
 * structure, keyword and target description are embedded. Descriptions come
 * from the English overlay in templates/docs-en.json so the generated page is
 * fully English regardless of the raw catalogue language.
 */

import { readFileSync } from "node:fs";
import { CATEGORIES, COMMANDS, KEYWORDS, STRUCTURES, VERSION } from "kuza-core";
import {
  CUSTOM_MODULES,
  INSTALL_MODES,
  PROJECT_TARGETS,
  TARGETS,
  targetLines,
} from "./project-plan.js";

type Command = (typeof COMMANDS)[number];

type EnEntry = { description: string; example: string };
type EnDocs = {
  commands: Record<string, EnEntry>;
  structures: Record<string, EnEntry>;
  keywords: Record<string, EnEntry>;
};

const TEMPLATES = new URL("../templates/", import.meta.url);
const LOGO = readFileSync(new URL("public/favicon.svg", TEMPLATES), "utf8");
const EN: EnDocs = JSON.parse(readFileSync(new URL("docs-en.json", TEMPLATES), "utf8")) as EnDocs;

const enCommand = (id: string, fallback: EnEntry): EnEntry => EN.commands[id] ?? fallback;
const enStructure = (name: string, fallback: EnEntry): EnEntry => EN.structures[name] ?? fallback;
const enKeyword = (name: string, fallback: EnEntry): EnEntry => EN.keywords[name] ?? fallback;

/** English signatures for structures whose raw syntax still has Russian tokens. */
const EN_STRUCTURE_SYNTAX: Record<string, string> = {
  select: "select columns from table where condition order by column desc limit N",
  update: "update table set column = value where condition;",
  delete: "delete from table where condition;",
  insert: 'insert into users values <1, "Ava", 30>;',
};

const escapeHtml = (value: string): string =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char,
  );

const searchKey = (...parts: string[]): string => escapeHtml(parts.join(" ").toLowerCase());

function signature(command: Command): string {
  if (command.args === "none") return command.name;
  if (command.args === "single") return `${command.name} >> ${command.params[0] ?? "value"}`;
  if (command.args === "block") return `${command.name}<"class"> >> [ ... ]`;
  return `${command.name} >> <${command.params.join(", ")}>`;
}

function commandRow(command: Command): string {
  const aliases = command.aliases.length
    ? `<span class="alias">alias: ${command.aliases.map(escapeHtml).join(", ")}</span>`
    : "";
  const en = enCommand(command.id, { description: command.description, example: command.example });
  return `<article class="cmd" data-kind="command" data-search="${searchKey(
    command.name,
    command.aliases.join(" "),
    command.category,
    en.description,
    en.example,
    "command built-in",
  )}">
    <div class="cmd-head"><code>${escapeHtml(signature(command))}</code>${aliases}</div>
    <p class="cmd-desc">${escapeHtml(en.description)}</p>
    <pre><code>${escapeHtml(en.example)}</code></pre>
  </article>`;
}

function structureCard(item: (typeof STRUCTURES)[number]): string {
  const en = enStructure(item.name, { description: item.description, example: item.example });
  const syntax = EN_STRUCTURE_SYNTAX[item.name] ?? item.syntax;
  return `<article class="doc-card" data-kind="structure" data-search="${searchKey(
    item.name,
    "structure syntax",
    syntax,
    en.description,
    en.example,
  )}">
    <div class="cmd-head"><code>${escapeHtml(syntax)}</code></div>
    <p class="cmd-desc">${escapeHtml(en.description)}</p>
    <pre><code>${escapeHtml(en.example)}</code></pre>
  </article>`;
}

function keywordCard(item: (typeof KEYWORDS)[number]): string {
  const en = enKeyword(item.name, { description: item.description, example: item.example });
  return `<article class="doc-card small" data-kind="keyword" data-search="${searchKey(
    item.name,
    "keyword operator",
    en.description,
    en.example,
  )}">
    <div class="cmd-head"><code>${escapeHtml(item.name)}</code></div>
    <p class="cmd-desc">${escapeHtml(en.description)}</p>
    <pre><code>${escapeHtml(en.example)}</code></pre>
  </article>`;
}

function categorySection(id: string, titleEn: string, index: number): string {
  const items = COMMANDS.filter((command) => command.category === id);
  if (items.length === 0) return "";
  return `<section class="cat" id="cat-${escapeHtml(id)}" data-cat>
    <div class="cat-head">
      <h3>${escapeHtml(titleEn)}</h3>
      <span class="count">${items.length} commands</span>
      <a class="back-top" href="#commands">Back to top</a>
    </div>
    <div class="grid">${items.map(commandRow).join("\n")}</div>
  </section>`;
}

const NAV_SECTIONS: Array<{ id: string; label: string; group: string }> = [
  { id: "start", label: "Quick start", group: "Getting started" },
  { id: "targets", label: "Development targets", group: "Getting started" },
  { id: "modes", label: "Install modes and modules", group: "Getting started" },
  { id: "cli", label: "CLI reference", group: "Getting started" },
  { id: "structure", label: "Project files", group: "Building" },
  { id: "frontend", label: "Frontend and styling", group: "Building" },
  { id: "mobile", label: "Mobile and Android", group: "Building" },
  { id: "backend", label: "Backend and server", group: "Building" },
  { id: "language", label: "Language basics", group: "Language" },
  { id: "structures", label: "Control flow and syntax", group: "Language" },
  { id: "keywords", label: "Keywords and operators", group: "Language" },
  { id: "data", label: "Tables and data", group: "Language" },
  { id: "async", label: "Async and errors", group: "Language" },
  { id: "http", label: "HTTP and files", group: "Language" },
  { id: "typescript", label: "TypeScript and declarations", group: "Tooling" },
  { id: "integrations", label: "Verified integrations", group: "Tooling" },
  { id: "ai", label: "AI assistant and agent", group: "Tooling" },
  { id: "config", label: "Configuration and plugins", group: "Tooling" },
  { id: "verify", label: "Check, build and verify", group: "Tooling" },
  { id: "commands", label: "Built-in command reference", group: "Reference" },
];

const MODE_DESCRIPTIONS: Record<string, string> = {
  minimal: "Adds only package.json with the kuza-lang dependency. No starter files, no scripts, no directories.",
  standard: "Starter files for the chosen target (or a browser starter when no target is given). Existing projects keep their files.",
  full: "Adds every starter file for the chosen target without replacing existing files unless --force is passed.",
  integration: "Adds only the selected verified integration's files, dependency and scripts. Requires --integration <id>.",
  custom: "Uses exactly the modules listed with --with. Modules can be combined unless they conflict (page and script both create main.kuza).",
  script: "A single console program in main.kuza. Use it for scripts, automation and examples without a browser shell.",
};

const MODULE_DESCRIPTIONS: Record<string, string> = {
  page: "Browser page: index.html, main.kuza, public/favicon.svg and public/styles.css.",
  script: "Console entry: main.kuza from the script template.",
  server: "HTTP backend entry: server.kuza with health, echo and parameter routes.",
  mobile: "Installable mobile web app: mobile index.html, main.kuza, manifest.webmanifest and service worker.",
  docs: "Local reference: public/docs.html, generated by the CLI.",
  agent: "AGENTS.md with the rules kuza agent follows.",
  env: ".env.example with optional AI and provider configuration.",
  readme: "README.md with project-specific commands.",
  gitignore: ".gitignore covering node_modules, dist, .env and local files.",
  integration: "Planned integration files only. Combine with --integration.",
};

/** Full, self-contained HTML document. */
export function docsHtml(): string {
  const navGroups: string[] = [];
  const seenGroups = new Set<string>();
  for (const item of NAV_SECTIONS) {
    if (seenGroups.has(item.group)) continue;
    seenGroups.add(item.group);
    const entries = NAV_SECTIONS.filter((entry) => entry.group === item.group)
      .map(
        (entry) =>
          `<a href="#${entry.id}" data-nav="${entry.id}">${escapeHtml(entry.label)}</a>`,
      )
      .join("");
    navGroups.push(`<div class="nav-group"><span class="nav-label">${escapeHtml(item.group)}</span>${entries}</div>`);
  }

  const targets = PROJECT_TARGETS.map((id) => {
    const target = TARGETS[id];
    const status =
      target.status === "foundation"
        ? "PWA foundation"
        : target.status === "configurable"
          ? "Configurable"
          : "Available";
    const modules = target.defaultModules.length
      ? target.defaultModules.map((module) => `<code>${escapeHtml(module)}</code>`).join(", ")
      : "none (choose with --with)";
    const integration = target.recommendedIntegrations.length
      ? target.recommendedIntegrations.map((item) => `<code>${escapeHtml(item)}</code>`).join(", ")
      : "none recommended yet";
    return `<tr data-search="${searchKey(target.id, target.label, target.tagline, target.description, modules, status)}">
      <td><code>${escapeHtml(target.id)}</code><span class="cell-note">${escapeHtml(target.tagline)}</span></td>
      <td><span class="tag ${target.status === "foundation" ? "tag-warn" : "tag-ok"}">${status}</span></td>
      <td>${escapeHtml(target.description)}</td>
      <td>${modules}<span class="cell-note">Run: <code>${escapeHtml(target.runCommand)}</code></span></td>
      <td>${integration}</td>
    </tr>`;
  }).join("\n");

  const modes = INSTALL_MODES.map((mode) => {
    const description = MODE_DESCRIPTIONS[mode] ?? "";
    return `<tr data-search="${searchKey(mode, "mode", description)}">
      <td><code>${escapeHtml(mode)}</code></td>
      <td>${escapeHtml(description)}</td>
    </tr>`;
  }).join("\n");

  const modules = CUSTOM_MODULES.map((module) => {
    const description = MODULE_DESCRIPTIONS[module] ?? "";
    return `<tr data-search="${searchKey(module, "module", description)}">
      <td><code>${escapeHtml(module)}</code></td>
      <td>${escapeHtml(description)}</td>
    </tr>`;
  }).join("\n");

  const cliRows: Array<[string, string, string]> = [
    ["kuza", "interactive REPL", "repl"],
    ["kuza --version, -v", "print CLI and core versions", "version"],
    ["kuza help, --help, -h", "show grouped help", "help"],
    ["kuza new <folder>", "create a project interactively when run in a terminal", "create project scaffold init"],
    ["kuza new <folder> --target <id>", "create from a target: frontend, backend, mobile, fullstack, custom", "target create project"],
    ["kuza new <folder> --mode <mode>", "minimal, standard, full, integration, custom, script", "mode create project"],
    ["kuza new <folder> --with <modules>", "explicit module list for custom mode/target", "with modules custom"],
    ["kuza new <folder> --without <modules>", "remove modules from the planned set", "without modules"],
    ["kuza new <folder> --integration <id>", "add verified integrations (comma-separated) while creating", "integration create project"],
    ["kuza new <folder> --dry-run", "print the plan without writing files", "dry run preview create"],
    ["kuza new <folder> --force", "allow overwriting existing files when creating", "force overwrite create"],
    ["kuza new --list-targets", "print target defaults and status", "targets list"],
    ["kuza new --help", "show creation flags, modes and examples", "help create"],
    ["kuza start, kuza dev", "start the development server at http://localhost:5173", "dev server preview start"],
    ["kuza build", "build the project into dist/", "build production dist"],
    ["kuza check", "compile every .kuza file without running it", "check syntax compile verify"],
    ["kuza run <file.kuza>", "execute a file in Node.js", "run script execute"],
    ["kuza serve <file.kuza>", "start an HTTP server from route definitions", "serve backend http server"],
    ["kuza android init", "install Capacitor and create the Android project", "mobile android capacitor apk"],
    ["kuza android sync", "build the web app and sync it to Android", "mobile android capacitor"],
    ["kuza android build", "assemble a debug APK with Gradle", "mobile android apk build"],
    ["kuza watch <file.kuza> [--web]", "rebuild or rerun when the file changes", "watch rebuild"],
    ["kuza integrations", "list verified and roadmap integrations; supports --search, --status, --category, --json", "integrations list catalog"],
    ["kuza integrate <id>", "safely add a verified integration (alias: add); supports --check, --dry-run, --json, --help", "integrate add integration help"],
    ["kuza inspect [id]", "diagnose installed packages, versions and recommendations", "inspect diagnose dependencies"],
    ["kuza adapters", "discover and validate third-party adapters (Adapter SDK)", "adapters adapter sdk"],
    ["kuza types <file.kuza>", "generate .d.ts declarations, or analyze a package with --package; supports --out, --stdout, --json, --help", "types dts declarations typescript help"],
    ["kuza remove", "remove kuza-lang from package.json and keep user files; supports --dry-run, --json, --help", "remove uninstall help"],
    ["kuza docs", "open the local reference; creates public/docs.html if missing", "docs documentation reference"],
    ['kuza ai "question"', "AI assistant that reads project files; needs a configured key", "ai ask assistant"],
    ["kuza ai --doctor", "show AI provider configuration and how to fix it", "ai doctor setup"],
    ['kuza agent "task"', "AI developer that reads, edits, installs and checks; needs a configured key", "agent do ai developer"],
    ["kuza agent --init", "create AGENTS.md rules for the agent", "agent init rules"],
    ["kuza agent --mode <mode>", "precise, creative or engineering", "agent mode"],
    ["kuza agent --doctor", "AI setup plus project context overview", "agent doctor"],
    ["kuza doctor", "diagnose stale global installs and PATH issues", "doctor troubleshooting"],
    ["kuza upgrade", "update kuza-lang in the current project", "upgrade update"],
  ];
  const cliRowsHtml = cliRows
    .map(
      ([command, description, terms]) => `<tr data-search="${searchKey(command, description, terms)}">
        <td><code>${escapeHtml(command)}</code></td>
        <td>${escapeHtml(description)}</td>
      </tr>`,
    )
    .join("\n");

  const structuresHtml = STRUCTURES.map(structureCard).join("\n");
  const keywordsHtml = KEYWORDS.map(keywordCard).join("\n");

  const categoriesHtml = CATEGORIES.map((category, index) =>
    categorySection(category.id, category.titleEn || category.title, index),
  ).join("\n");
  const commandCount = COMMANDS.length;
  const structureCount = STRUCTURES.length;
  const keywordCount = KEYWORDS.length;

  const categoryChips = CATEGORIES.map((category) => {
    const count = COMMANDS.filter((command) => command.category === category.id).length;
    if (count === 0) return "";
    return `<a class="chip" href="#cat-${escapeHtml(category.id)}">${escapeHtml(category.titleEn || category.title)} <span>${count}</span></a>`;
  }).join("");

  const targetsSummary = targetLines()
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="dark" />
<title>Kuza ${VERSION} - documentation</title>
<style>
:root{--bg:#090a0c;--panel:#101317;--panel-2:#14181d;--line:rgba(244,241,234,.11);--line-strong:rgba(244,241,234,.2);--text:#f4f1ea;--muted:#98a1ab;--faint:#68717c;--accent:#ff6b2c;--accent-soft:#ffb38f;--green:#43d17c;--amber:#ffd166;--mono:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",Menlo,monospace;--sans:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:24px}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.68 var(--sans);-webkit-font-smoothing:antialiased}
a{color:var(--accent-soft);text-decoration:none}
a:hover{text-decoration:underline}
code,pre{font-family:var(--mono)}
button{font:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.skip{position:fixed;left:14px;top:-50px;z-index:200;background:var(--accent);color:#1a0a03;padding:8px 12px;border-radius:7px;font-weight:700}
.skip:focus{top:12px}
.layout{display:grid;grid-template-columns:286px minmax(0,1fr);min-height:100vh}
.sidebar{position:sticky;top:0;height:100vh;overflow:auto;background:#0b0d10;border-right:1px solid var(--line);padding:22px 16px 32px;scrollbar-width:thin;scrollbar-color:#2e343d transparent}
.brand{display:flex;align-items:center;gap:9px;padding:2px 6px}
.brand svg{width:27px;height:27px;border-radius:6px;flex:none}
.brand b{font-size:20px;font-weight:800;letter-spacing:-.04em;color:#fff}
.brand span{margin-left:auto;font:600 10px var(--mono);color:var(--accent-soft);border:1px solid rgba(255,107,44,.3);background:rgba(255,107,44,.08);border-radius:99px;padding:3px 7px}
.search-wrap{position:sticky;top:0;z-index:5;background:#0b0d10;padding:16px 0 12px;margin-top:8px}
.search-box{position:relative}
.search-box input{width:100%;background:#080a0c;border:1px solid var(--line-strong);color:var(--text);border-radius:9px;padding:10px 58px 10px 12px;font-size:13.5px;outline:none}
.search-box input:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(255,107,44,.12)}
.search-box input::placeholder{color:var(--faint)}
.search-box kbd{position:absolute;right:9px;top:50%;transform:translateY(-50%);font:600 10px var(--mono);color:var(--faint);border:1px solid var(--line);border-radius:5px;padding:3px 5px;background:var(--panel);pointer-events:none}
.search-status{color:var(--faint);font-size:11.5px;margin:8px 2px 0;line-height:1.45}
.nav-group{margin-top:14px}
.nav-label{display:block;color:var(--faint);font:600 10px/1.3 var(--mono);text-transform:uppercase;letter-spacing:.11em;padding:0 8px 6px}
.sidebar nav{display:flex;flex-direction:column;gap:1px}
.sidebar nav a{color:var(--muted);padding:6px 9px;border-radius:7px;font-size:13px;border-left:2px solid transparent}
.sidebar nav a:hover{color:var(--text);background:rgba(255,255,255,.045);text-decoration:none}
.sidebar nav a[aria-current="true"]{color:var(--text);background:rgba(255,107,44,.1);border-left-color:var(--accent)}
.sidebar-foot{margin-top:20px;padding:12px 8px 0;border-top:1px solid var(--line);color:var(--faint);font-size:11.5px;line-height:1.55}
.sidebar-foot code{color:var(--accent-soft);font-size:11px}
.main{min-width:0;padding:36px clamp(20px,4vw,58px) 100px;max-width:1220px}
.mobile-bar{display:none}
.hero-head{border-bottom:1px solid var(--line);padding-bottom:26px;margin-bottom:28px}
.hero-head h1{font-size:clamp(32px,5vw,50px);line-height:1.04;letter-spacing:-.05em;margin:0;font-weight:800;color:#fff}
.lead{color:var(--muted);font-size:16.5px;max-width:780px;margin:16px 0 0}
.hero-meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.pill{font:600 11px var(--mono);color:var(--muted);border:1px solid var(--line);border-radius:99px;padding:5px 9px;background:rgba(255,255,255,.025)}
.pill b{color:var(--text)}
.panel{background:linear-gradient(150deg,var(--panel-2),#0d1014);border:1px solid var(--line);border-radius:14px;padding:24px;margin-bottom:18px;scroll-margin-top:24px}
.panel h2{font-size:22px;letter-spacing:-.025em;margin:0 0 14px;color:#fff;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.panel h2 .num{display:inline-grid;place-items:center;min-width:28px;height:24px;padding:0 6px;border-radius:6px;background:rgba(255,107,44,.1);border:1px solid rgba(255,107,44,.25);color:var(--accent-soft);font:700 10px var(--mono)}
h3{font-size:13px;margin:24px 0 9px;color:var(--accent-soft);font-family:var(--mono);text-transform:uppercase;letter-spacing:.09em}
p{margin:10px 0}
.muted{color:var(--muted)}
.small{font-size:13px}
pre{background:#07090b;border:1px solid var(--line);border-radius:9px;padding:13px 15px;overflow:auto;margin:10px 0 0;line-height:1.65}
pre code{font:12.5px/1.65 var(--mono);color:#d7dfe7}
:not(pre)>code{font-size:.9em;color:var(--accent-soft);background:rgba(255,107,44,.08);border:1px solid rgba(255,107,44,.16);border-radius:5px;padding:1px 5px}
.table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:10px;margin-top:12px}
table{width:100%;border-collapse:collapse;font-size:13.5px}
th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--muted);font:600 10.5px var(--mono);text-transform:uppercase;letter-spacing:.08em;background:rgba(255,255,255,.02);white-space:nowrap}
tr:last-child td{border-bottom:0}
td code{white-space:nowrap}
.cell-note{display:block;color:var(--faint);font-size:12px;margin-top:4px;line-height:1.45}
.tag{display:inline-block;font:600 10px var(--mono);padding:3px 6px;border-radius:5px;border:1px solid var(--line-strong);white-space:nowrap}
.tag-ok{color:#9fe7bc;border-color:rgba(67,209,124,.3);background:rgba(67,209,124,.07)}
.tag-warn{color:#ffe1a1;border-color:rgba(255,209,102,.3);background:rgba(255,209,102,.07)}
.callout{border-left:2px solid var(--accent);padding:10px 14px;background:rgba(255,107,44,.055);border-radius:0 8px 8px 0;color:#c7c0b8;font-size:13.5px;margin-top:14px}
.callout strong{color:var(--text)}
.callout.warn{border-left-color:var(--amber);background:rgba(255,209,102,.045);color:#c9c1ad}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px}
.grid.two{grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.doc-card,.cmd{background:var(--panel);border:1px solid var(--line);border-radius:11px;padding:15px;min-width:0}
.doc-card.small{padding:13px}
.cmd-head{display:flex;flex-wrap:wrap;align-items:center;gap:7px}
.cmd-head code{color:#ffc39f;font-size:13px;font-weight:600;overflow-wrap:anywhere}
.alias{font:500 10px var(--mono);color:var(--muted);border:1px solid var(--line);border-radius:99px;padding:2px 7px}
.cmd-desc{color:var(--muted);font-size:13px;margin:8px 0 0;line-height:1.55}
.doc-card pre,.cmd pre{margin-top:9px;padding:8px 10px}
.doc-card pre code,.cmd pre code{font-size:11.5px}
.cat{margin:30px 0 0;scroll-margin-top:24px}
.cat-head{display:flex;align-items:baseline;gap:10px;margin-bottom:10px;border-bottom:1px solid var(--line);padding-bottom:8px}
.cat-head h3{margin:0;font-size:15px;letter-spacing:-.01em;text-transform:none;color:#fff}
.cat-head .count{font:500 11px var(--mono);color:var(--faint)}
.back-top{margin-left:auto;font-size:11px;color:var(--faint)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);border:1px solid var(--line);background:rgba(255,255,255,.025);border-radius:99px;padding:4px 9px}
.chip span{font:600 10px var(--mono);color:var(--faint)}
.chip:hover{color:var(--text);border-color:var(--line-strong);text-decoration:none}
.commands-toolbar{position:sticky;top:0;z-index:4;background:rgba(13,16,20,.94);backdrop-filter:blur(10px);border:1px solid var(--line);border-radius:11px;padding:12px 14px;margin-top:14px}
.commands-toolbar input{width:100%;background:#080a0c;border:1px solid var(--line-strong);color:var(--text);border-radius:8px;padding:10px 12px;font-size:14px;outline:none}
.commands-toolbar input:focus{border-color:var(--accent)}
.commands-toolbar .hint{color:var(--faint);font-size:12px;margin:8px 0 0}
.empty{display:none;color:var(--muted);padding:26px 10px;text-align:center;border:1px dashed var(--line-strong);border-radius:11px;margin-top:16px}
.empty.show{display:block}
.search-hidden{display:none!important}
.footer-note{color:var(--faint);font-size:12px;border-top:1px solid var(--line);margin-top:34px;padding-top:18px}
kbd{font:600 10px var(--mono);border:1px solid var(--line);border-radius:4px;padding:1px 4px;color:var(--muted)}
@media(max-width:940px){
  .layout{grid-template-columns:1fr}
  .mobile-bar{display:flex;align-items:center;gap:10px;position:sticky;top:0;z-index:20;background:rgba(9,10,12,.95);backdrop-filter:blur(12px);border-bottom:1px solid var(--line);padding:10px 16px}
  .mobile-bar .brand{padding:0}
  .mobile-bar button{margin-left:auto;background:transparent;border:1px solid var(--line-strong);color:var(--text);border-radius:7px;padding:6px 10px;font-size:12.5px;cursor:pointer}
  .sidebar{display:none;position:fixed;left:0;right:0;top:49px;bottom:0;height:auto;z-index:19;border-right:0}
  .sidebar.open{display:block}
  .sidebar nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:2px}
  .main{padding:26px 18px 80px}
}
@media(max-width:600px){
  .panel{padding:17px;border-radius:12px}
  .grid{grid-template-columns:1fr}
  .commands-toolbar{position:static}
}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
/* Shared Kuza palette and restrained document layout. */
:root{--bg:#101417;--panel:#171c20;--panel-2:#171c20;--line:#30363b;--line-strong:#41484e;--text:#f1eee8;--muted:#a2a9af;--faint:#818a92;--accent:#fb923c;--accent-soft:#fb923c;--green:#a2a9af;--amber:#fb923c}
html{scroll-behavior:auto}
.layout{grid-template-columns:250px minmax(0,1fr)}
.sidebar,.search-wrap{background:var(--bg)}
.sidebar{padding:24px 16px;border-right:1px solid var(--line)}
.brand span,.pill,.panel h2 .num,.tag,.chip,.alias{background:transparent;border-color:var(--line);color:var(--muted);border-radius:5px}
.sidebar nav a{border-radius:4px;padding:5px 9px}
.sidebar nav a[aria-current="true"]{background:var(--panel);border-left-color:var(--accent)}
.main{max-width:1100px;padding:48px clamp(24px,5vw,68px) 80px}
.hero-head h1{color:var(--text);font-weight:700}
.hero-meta{display:none}
.panel{background:transparent;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:0 0 28px;margin:0 0 30px}
.panel h2{color:var(--text);font-weight:650}
.panel h2 .num{border:0;min-width:0;height:auto;padding:0;color:var(--faint)}
.doc-card,.cmd{background:var(--panel);border-radius:6px}
pre,.search-box input,.commands-toolbar input{background:var(--panel);border-radius:6px}
.commands-toolbar,.mobile-bar{background:var(--bg);backdrop-filter:none}
.callout,.callout.warn{background:transparent;border-left-color:var(--accent);color:var(--muted)}
.cmd-head code,:not(pre)>code{color:var(--accent);background:transparent;border-color:transparent}
.tag-ok,.tag-warn{background:transparent;color:var(--muted);border-color:var(--line)}
@media(max-width:940px){.layout{grid-template-columns:1fr}}
.layout{grid-template-columns:268px minmax(0,1fr)}
.sidebar{background:#151a1e;padding:26px 20px}
.brand{margin-bottom:14px}
.brand span{border:0;color:var(--faint)}
.search-wrap{background:#151a1e;margin:0;padding:0 0 12px}
.search-box input{background:var(--bg);padding:11px 34px 11px 12px}
.search-status{font-size:11px}
.nav-group{margin-top:20px}
.nav-group a{display:block}
.nav-label{color:var(--accent);letter-spacing:.1em}
.sidebar nav a{padding:7px 10px}
.sidebar nav a{border-left:0;padding:7px 12px}
.sidebar nav a[aria-current="true"]{background:#252b30;border-left:0;color:var(--text);font-weight:650;box-shadow:inset 0 0 0 1px var(--line)}
.main{max-width:1120px;padding:clamp(28px,5vw,76px) clamp(24px,6vw,88px) 80px}
.hero-head{border:0;padding:0;margin:0 0 36px}
.doc-kicker{font:600 11px var(--mono);letter-spacing:.13em;color:var(--accent);margin:0 0 14px}
.hero-head h1{font-size:clamp(38px,5vw,68px);line-height:1.02;letter-spacing:-.065em}
.hero-head .lead{font-size:19px;line-height:1.5;max-width:620px;margin-top:14px}
.quick-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:20px 0}
.quick-step{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:18px;min-width:0}
.quick-step .step-label{color:var(--accent);font:600 11px var(--mono);letter-spacing:.09em}
.quick-step h3{font:650 19px var(--sans);text-transform:none;letter-spacing:-.025em;color:var(--text);margin:8px 0}
.quick-step pre{background:var(--bg);padding:12px;margin-top:12px}
.quick-step p{font-size:14px;color:var(--muted);margin:6px 0}
.doc-index{display:flex;flex-wrap:wrap;gap:12px 24px;margin:20px 0 0;padding:14px 0;border-block:1px solid var(--line)}
.doc-index a{font-size:14px;font-weight:600}
.panel h2 .num{display:none}
.panel{margin-bottom:38px;padding-bottom:34px}
.panel h2{font-size:26px;letter-spacing:-.035em}
.panel#start{border-bottom:1px solid var(--line)}
@media(max-width:940px){.layout{grid-template-columns:1fr}.sidebar{padding:18px}.main{padding:30px 20px 70px}}
@media(max-width:650px){.quick-grid{grid-template-columns:1fr}.hero-head h1{font-size:40px}}
</style>
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
<div class="layout">
  <header class="mobile-bar">
    <div class="brand">${LOGO}<b>kuza</b></div>
    <button type="button" id="nav-toggle" aria-expanded="false" aria-controls="sidebar">Contents</button>
  </header>
  <aside class="sidebar" id="sidebar">
    <div class="brand">${LOGO}<b>kuza</b><span>v${escapeHtml(VERSION)}</span></div>
    <div class="search-wrap">
      <div class="search-box">
        <input id="q" type="search" placeholder="Search docs and commands" autocomplete="off" spellcheck="false" aria-label="Search documentation" />
        <kbd>/</kbd>
      </div>
      <p class="search-status" id="search-status">${commandCount} commands, ${structureCount} structures, ${keywordCount} keywords</p>
    </div>
    <nav id="sidebar-nav" aria-label="Documentation sections">
      ${navGroups.join("\n")}
    </nav>
    <div class="sidebar-foot">
      Generated locally for Kuza ${escapeHtml(VERSION)}. Works offline in <code>public/docs.html</code>.<br />
      Tip: press <kbd>/</kbd> to search, <kbd>Esc</kbd> to clear.
    </div>
  </aside>

  <main class="main" id="content">
    <div class="hero-head">
      <p class="doc-kicker">KUZA / DOCUMENTATION</p>
      <h1>Documentation</h1>
      <p class="lead">Build your first application, explore the language and find CLI commands.</p>
      <div class="doc-index"><a href="#start">Quick start ↓</a><a href="#language">Language basics ↓</a><a href="#cli">CLI reference ↓</a><a href="#integrations">Integrations ↓</a></div>
      <div class="hero-meta">
        <span class="pill"><b>${commandCount}</b> built-in commands</span>
        <span class="pill"><b>${PROJECT_TARGETS.length}</b> targets</span>
        <span class="pill"><b>5</b> project families</span>
        <span class="pill"><b>${structureCount}</b> structures</span>
        <span class="pill"><b>${keywordCount}</b> keywords</span>
      </div>
    </div>

    <section class="panel" id="start" data-search="${searchKey(
      "quick start install create run build check first project",
    )}">
      <h2><span class="num">01</span>Quick start</h2>
      <div class="quick-grid">
        <div class="quick-step"><span class="step-label">01 / NEW PROJECT</span><h3>Create and run</h3><p>In an empty folder, choose your starter options.</p><pre><code>npm create kuza@latest
npm run dev</code></pre></div>
        <div class="quick-step"><span class="step-label">02 / EXISTING PROJECT</span><h3>Add Kuza</h3><p>Install the CLI and compiler into your application.</p><pre><code>npm install kuza-lang
npx kuza help</code></pre></div>
      </div>
      <p>Open the localhost URL printed by the dev server. To create a folder instead, run <code>npm create kuza@latest -- my-app</code>, then <code>cd my-app</code>.</p>
      <p>For an existing app, use <code>npm install kuza-lang</code>. This adds the CLI and compiler without creating a starter.</p>
      <p class="small muted">Use <code>--yes</code> for defaults, <code>--backend</code> or <code>--mobile</code> to opt in, <code>--no-starter</code> for dependency only, or <code>--no-install</code> to skip npm install.</p>
      <h3>Typical commands</h3>
      <pre><code>npm run dev           # start localhost
npm run build         # production output in dist/
npm run check         # check Kuza files
npx kuza docs         # open the local reference
npx kuza help         # list CLI commands
npx kuza ai --doctor  # check optional AI configuration</code></pre>
    </section>

    <section class="panel" id="targets" data-search="${searchKey(
      "development targets frontend backend mobile fullstack custom project type",
    )}">
      <h2><span class="num">02</span>Development targets</h2>
      <p>A target describes what you are building. Use <code>npm create kuza@latest</code> for guided setup, or <code>kuza new</code> with an explicit target for advanced setup.</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Target</th><th>Status</th><th>What you get</th><th>Default modules</th><th>Recommended verified integrations</th></tr></thead>
          <tbody>${targets}</tbody>
        </table>
      </div>
      <h3>Target defaults at a glance</h3>
      <ul class="small muted">${targetsSummary}</ul>
      <div class="callout"><strong>Android packaging</strong> is available through <code>kuza android init</code> and <code>kuza android build</code>. The mobile target also produces an installable PWA.</div>
    </section>

    <section class="panel" id="modes" data-search="${searchKey(
      "install modes minimal standard full integration custom script modules with without",
    )}">
      <h2><span class="num">03</span>Install modes and modules</h2>
      <p>Modes control how much scaffolding is written. Combine a target with a mode only when you want to override the target defaults. Existing files are preserved unless <code>--force</code> is passed.</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Mode</th><th>Behavior</th></tr></thead>
          <tbody>${modes}</tbody>
        </table>
      </div>
      <h3>Modules for --with / --without</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Module</th><th>Creates</th></tr></thead>
          <tbody>${modules}</tbody>
        </table>
      </div>
      <pre><code>npx kuza new api --target backend
npx kuza new api --target backend --mode integration --integration zod
npx kuza new lib --target custom --with server,docs,agent --integration express
npx kuza new site --target frontend --without docs,agent
npx kuza new old-js --mode minimal</code></pre>
      <p class="small muted">Scripts follow the selected target: backend uses <code>dev</code>/<code>start</code> with <code>kuza serve server.kuza</code>; fullstack adds both <code>kuza dev</code> and <code>kuza serve server.kuza</code>; frontend and mobile run <code>kuza dev</code>. Build and check scripts are added when browser or server modules are present.</p>
    </section>

    <section class="panel" id="cli" data-search="${searchKey(
      "cli commands reference flags new dev build check serve run watch integrations integrate inspect adapters types remove docs ai agent doctor upgrade",
    )}">
      <h2><span class="num">04</span>CLI reference</h2>
      <p>Every exposed command is listed below. Run <code>kuza &lt;command&gt; --help</code> where available for focused flags, or <code>kuza --help</code> for the grouped summary.</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Command</th><th>What it does</th></tr></thead>
          <tbody>${cliRowsHtml}</tbody>
        </table>
      </div>
      <p class="small muted">Shortcuts: <code>n</code> new, <code>d</code> dev, <code>b</code> build, <code>c</code> check, <code>r</code> run, <code>s</code> serve, <code>a</code> ai, <code>g</code> agent, <code>u</code> upgrade, <code>h</code> help, <code>v</code> version. Run plain <code>kuza</code> for the interactive REPL.</p>
    </section>

    <section class="panel" id="structure" data-search="${searchKey(
      "project files structure package json main kuza server index public docs agents env gitignore",
    )}">
      <h2><span class="num">05</span>Project files</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>File</th><th>Purpose</th></tr></thead>
          <tbody>
            <tr data-search="${searchKey("package json scripts dependencies project")}"><td><code>package.json</code></td><td>Project metadata, dependencies and scripts generated for the target.</td></tr>
            <tr data-search="${searchKey("main kuza view app frontend entry")}"><td><code>main.kuza</code></td><td>Frontend entry: views, markup, state and handlers in one file.</td></tr>
            <tr data-search="${searchKey("server kuza backend routes api http")}"><td><code>server.kuza</code></td><td>Backend entry for <code>backend</code> and <code>fullstack</code> targets: routes, JSON responses and <code>listen</code>.</td></tr>
            <tr data-search="${searchKey("index html page shell tailwind favicon styles")}"><td><code>index.html</code></td><td>Page shell with the <code>{main.kuza}</code> mount point. Mobile projects use a mobile-first shell with manifest and service worker registration.</td></tr>
            <tr data-search="${searchKey("public directory static assets manifest service worker favicon styles")}"><td><code>public/</code></td><td>Static assets copied into <code>dist/</code>: favicon, styles, and for mobile also <code>manifest.webmanifest</code> and <code>sw.js</code>.</td></tr>
            <tr data-search="${searchKey("public docs html local reference offline")}"><td><code>public/docs.html</code></td><td>This offline reference, regenerated by <code>kuza docs</code>.</td></tr>
            <tr data-search="${searchKey("kuza integrations directory generated files")}"><td><code>kuza/integrations/&lt;id&gt;/</code></td><td>Files installed by verified integrations. Existing files are never overwritten without confirmation.</td></tr>
            <tr data-search="${searchKey("agents md rules ai agent")}"><td><code>AGENTS.md</code></td><td>Project rules read by <code>kuza agent</code>. Generate with <code>kuza agent --init</code>.</td></tr>
            <tr data-search="${searchKey("env example environment ai keys gitignore")}"><td><code>.env.example</code></td><td>Commented template for optional AI provider variables. Copy to <code>.env</code>; <code>.env</code> stays in <code>.gitignore</code>.</td></tr>
            <tr data-search="${searchKey("kuza config js plugins hooks custom commands")}"><td><code>kuza.config.js</code></td><td>Optional plugins and custom commands with compile, build and run hooks.</td></tr>
            <tr data-search="${searchKey("readme start md project notes")}"><td><code>README.md</code>, <code>START.md</code></td><td>Project-specific setup and next steps.</td></tr>
          </tbody>
        </table>
      </div>
      <div class="callout">Kuza files always use the <code>.kuza</code> extension. There is no <code>.qza</code> extension and no <code>main.html</code>; the build writes <code>dist/index.html</code>.</div>
    </section>

    <section class="panel" id="frontend" data-search="${searchKey(
      "frontend browser view render state tailwind stylesheet html kuza",
    )}">
      <h2><span class="num">06</span>Frontend and styling</h2>
      <p>A <code>view</code> describes markup and binds to state. Assigning to a variable updates the view; handlers do not call a render function manually.</p>
      <pre><code>:count = 0;

view App&lt;&gt; &gt;&gt; [
  heading &gt;&gt; "Count: {count}";
  button &gt;&gt; &lt;"Increment", bump&gt;;
  render;
];

func bump&lt;&gt; &gt;&gt; [
  count = count + 1;
];</code></pre>
      <p><code>kuza dev</code> serves the page at <code>http://localhost:5173</code> with reload. <code>kuza build</code> writes static HTML and assets to <code>dist/</code>. The starter shell loads Tailwind from the Play CDN for prototyping; replace it with your own build pipeline for production if needed, or keep <code>public/styles.css</code>.</p>
      <p class="small muted">React and Vue can be added as verified integrations for embedding Kuza views in existing apps or mounting components in a Kuza page. See <code>docs/integrations/react-existing-project.md</code> and <code>docs/integrations/vue-frontend-kuza-backend.md</code>.</p>
    </section>

    <section class="panel" id="mobile" data-search="${searchKey(
      "mobile pwa manifest service worker offline installable android ios capacitor react native flutter foundation",
    )}">
      <h2><span class="num">07</span>Mobile and Android</h2>
      <p><code>--target mobile</code> creates an installable Progressive Web App foundation:</p>
      <ul class="small muted">
        <li><code>index.html</code> with viewport-fit cover, theme color, manifest link and service worker registration.</li>
        <li><code>public/manifest.webmanifest</code> with standalone display, portrait orientation, theme colors and icon.</li>
        <li><code>public/sw.js</code> that caches the app shell and serves cached responses offline after the first load.</li>
        <li><code>main.kuza</code> mobile-first starter with touch-sized controls and a card layout.</li>
        <li><code>npm run dev</code> / <code>npm run build</code>; <code>dist/</code> includes the manifest and service worker.</li>
      </ul>
      <pre><code>npx kuza new pocket-app --target mobile
cd pocket-app
npm install
npm run dev
npm run build</code></pre>
      <h3>Build an Android APK</h3>
      <p>From the mobile project, install Node 20+, Android Studio with the Android SDK and a compatible JDK. Initialize Capacitor once, then build the debug APK.</p>
      <pre><code>npx kuza android init
npx kuza android build</code></pre>
      <p>The APK is written to <code>android/app/build/outputs/apk/debug/app-debug.apk</code>. Use <code>kuza android sync</code> to update the Android web assets. Release signing and Play Store publishing require separate configuration in Android Studio.</p>
      <div class="callout">Capacitor runs the Kuza web build in an Android WebView. Native features require Capacitor plugins. iOS and React Native builds are not provided by this command.</div>
      <p class="small muted">Test the PWA with <code>npm run build</code>, serve <code>dist/</code> over HTTPS or localhost, then use "Add to Home Screen" in a mobile browser. Service workers require a secure context (localhost works).</p>
    </section>

    <section class="panel" id="backend" data-search="${searchKey(
      "backend server routes respond listen request param query body http json api",
    )}">
      <h2><span class="num">08</span>Backend and server</h2>
      <p>The <code>backend</code> target ships <code>server.kuza</code>. Routes receive helper values <code>param</code>, <code>query</code>, <code>requestBody</code>, <code>requestHeader</code> and send JSON with <code>respond</code>.</p>
      <pre><code>func health&lt;&gt; &gt;&gt; [
  respond &gt;&gt; &lt;{ ok: true }, 200&gt;;
];

func hello&lt;&gt; &gt;&gt; [
  :name = param &gt;&gt; "name";
  respond &gt;&gt; &lt;{ message: "Hello, " + name }, 200&gt;;
];

route &gt;&gt; &lt;"GET", "/health", health&gt;;
route &gt;&gt; &lt;"GET", "/api/hello/:name", hello&gt;;
listen &gt;&gt; 3000;</code></pre>
      <p>Run it with <code>kuza serve server.kuza</code> or the generated <code>npm run dev</code>. In a <code>fullstack</code> project, <code>npm run dev</code> serves the frontend and <code>npm run server</code> runs the API. Verified integrations add ecosystem servers and middleware: Express, Fastify, Hono, Koa, CORS, Helmet, Pino and more.</p>
      <h3>Backend commands</h3>
      <div class="table-wrap"><table><tbody>
        <tr><td><code>kuza serve server.kuza</code></td><td>Start the HTTP API on its configured port.</td></tr>
        <tr><td><code>kuza check</code></td><td>Check server and client source files.</td></tr>
        <tr><td><code>kuza integrate express</code></td><td>Add an Express integration example.</td></tr>
        <tr><td><code>kuza inspect express</code></td><td>Inspect the installed integration.</td></tr>
      </tbody></table></div>
      <p class="small muted">Plugins live in <code>kuza.config.js</code> with <code>commands</code> and <code>plugins</code> arrays. Hooks include <code>onCompile</code>, <code>onBuild</code> and <code>onRun</code>.</p>
    </section>

    <section class="panel" id="language" data-search="${searchKey(
      "language basics variable function view state compile javascript syntax",
    )}">
      <h2><span class="num">09</span>Language basics</h2>
      <p>Kuza is a small language that compiles to JavaScript. Variables start with <code>:</code>, commands use <code>&gt;&gt;</code>, blocks use <code>[ ... ]</code> and functions and views use <code>&lt; ... &gt;</code> arguments.</p>
      <pre><code>:name = "Kuza";
log &gt;&gt; "Hello, " + name;

func add&lt;a, b&gt; &gt;&gt; [
  return a + b;
];

:total = add&lt;2, 3&gt;;
log &gt;&gt; "Total: " + total;</code></pre>
      <ul class="small muted">
        <li>One statement per line; semicolons are optional but commonly used.</li>
        <li><code>func</code> declares a function; <code>return</code> sends a value back.</li>
        <li><code>if</code> is written with <code>?</code> and else with <code>||</code>.</li>
        <li>String interpolation uses <code>"{value}"</code> inside views and templates.</li>
        <li>There is no separate type syntax: TypeScript declarations are generated from <code>.kuza</code> files with <code>kuza types</code>.</li>
      </ul>
    </section>

    <section class="panel" id="structures" data-search="${searchKey(
      "control flow structures syntax if else while for foreach try catch table select update delete insert use",
    )}">
      <h2><span class="num">10</span>Control flow and syntax</h2>
      <p>These are the built-in structures of the language. Each card shows the syntax, purpose and a working example.</p>
      <div class="grid">${structuresHtml}</div>
    </section>

    <section class="panel" id="keywords" data-search="${searchKey(
      "keywords operators literals true false null return func view render break continue",
    )}">
      <h2><span class="num">11</span>Keywords and operators</h2>
      <p>Keywords are reserved words recognized by the lexer and parser. Operators include <code>&gt;&gt;</code> (command call), <code>-&gt;</code> (lambda), <code>?</code> (condition), <code>||</code> (else), range and arithmetic operators.</p>
      <div class="grid">${keywordsHtml}</div>
    </section>

    <section class="panel" id="data" data-search="${searchKey(
      "tables data rows columns in memory select update delete insert arrays objects json",
    )}">
      <h2><span class="num">12</span>Tables and data</h2>
      <p>Tables are in-memory arrays of row objects with explicit columns. They are not a SQL database, but they give structured data a readable syntax and a set of commands such as <code>columns</code>, <code>whereRows</code>, <code>orderBy</code>, <code>groupBy</code>, <code>sumBy</code> and <code>mergeTables</code>.</p>
      <pre><code>:users = table&lt;id, name, age&gt;;
insert into users values &lt;1, "Ava", 30&gt;;
insert into users values &lt;2, "Ben", 17&gt;;

:adults = whereRows &gt;&gt; &lt;users, (row) -&gt; row.age &gt;= 18&gt;;
log &gt;&gt; adults;</code></pre>
      <p class="small muted">Persistence is explicit: use file commands, JSON or a verified integration such as <code>better-sqlite3</code> for real storage.</p>
    </section>

    <section class="panel" id="async" data-search="${searchKey(
      "async await promise error try catch abort controller timeout retry all allsettled mapasync",
    )}">
      <h2><span class="num">13</span>Async and errors</h2>
      <p>Async functions use promises. <code>await</code> waits for a value inside async work, and combinators are built-in commands:</p>
      <pre><code>async func load&lt;&gt; &gt;&gt; [
  :data = await fetchJson&lt;"https://example.com/data.json"&gt;;
  return data;
];

try &gt;&gt; [
  :result = await load&lt;&gt;;
  log &gt;&gt; result;
] catch&lt;e&gt; &gt;&gt; [
  err &gt;&gt; "Failed: " + e;
];</code></pre>
      <p class="small muted">Useful commands: <code>all</code>, <code>allSettled</code>, <code>race</code>, <code>any</code>, <code>timeout</code>, <code>retry</code>, <code>mapAsync</code>, <code>filterAsync</code>, <code>forEachAsync</code>, <code>abortController</code>, <code>abortError</code> and <code>callSafely</code>. Search their signatures in the command reference below.</p>
    </section>

    <section class="panel" id="http" data-search="${searchKey(
      "http fetch request response json files read write server requestbody requestheader query param",
    )}">
      <h2><span class="num">14</span>HTTP and files</h2>
      <p>Browser and Node code share commands for HTTP and filesystem work. Server routes use request helpers; client code uses fetch helpers.</p>
      <pre><code>:response = await fetchText&lt;"https://example.com"&gt;;
:data = await fetchJson&lt;"https://example.com/data.json"&gt;;

:content = await readFile&lt;"notes.txt"&gt;;
await writeFile&lt;"copy.txt", content&gt;;</code></pre>
      <p class="small muted">In Node, filesystem helpers run with Node's <code>fs/promises</code>. In the browser, use fetch and DOM commands. See the HTTP, Files, Server and Async categories in the reference for every command.</p>
    </section>

    <section class="panel" id="typescript" data-search="${searchKey(
      "typescript declarations dts types interop generate analyze package zod editor",
    )}">
      <h2><span class="num">15</span>TypeScript and declarations</h2>
      <p>Kuza compiles to JavaScript and can generate TypeScript declarations for interoperability with typed projects.</p>
      <pre><code>npx kuza types main.kuza --out dist/types
npx kuza types --package zod
npx kuza build main.kuza --lib</code></pre>
      <ul class="small muted">
        <li><code>kuza types &lt;file.kuza&gt;</code> writes <code>.d.ts</code> files for exported Kuza declarations and validates their structure.</li>
        <li><code>kuza types --package &lt;name&gt;</code> analyzes a package's bundled or installed type declarations and reports diagnostics.</li>
        <li><code>kuza check</code> validates every <code>.kuza</code> file without emitting output.</li>
        <li>Kuza itself has no TypeScript type annotation syntax; generated declarations are inferred conservatively from values and compiled expressions.</li>
      </ul>
      <p class="small muted">See <code>docs/typescript.md</code> in the repository for examples and current limits.</p>
    </section>

    <section class="panel" id="integrations" data-search="${searchKey(
      "integrations verified candidate planned roadmap install kuza integrate catalog status",
    )}">
      <h2><span class="num">16</span>Verified integrations</h2>
      <p>Integrations are tracked in three statuses:</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Status</th><th>Meaning</th><th>Installable</th></tr></thead>
          <tbody>
            <tr><td><code>verified</code></td><td>Real adapter, real package, end-to-end test and documented limits.</td><td><span class="tag tag-ok">Yes</span></td></tr>
            <tr><td><code>candidate</code></td><td>Planned with research notes, no verified adapter yet.</td><td><span class="tag tag-warn">No</span></td></tr>
            <tr><td><code>planned</code></td><td>On the roadmap, not implemented.</td><td><span class="tag tag-warn">No</span></td></tr>
          </tbody>
        </table>
      </div>
      <pre><code>npx kuza integrations --status verified
npx kuza integrations --search zod
npx kuza integrations --json
npx kuza inspect zod
npx kuza integrate zod
npx kuza integrate zod --check</code></pre>
      <p class="small muted">Verified examples include <code>zod</code>, <code>dayjs</code>, <code>react</code>, <code>vue</code>, <code>express</code>, <code>fastify</code>, <code>hono</code>, <code>koa</code>, <code>dotenv</code>, <code>cors</code>, <code>helmet</code>, <code>pino</code>, <code>lodash</code>, <code>axios</code>, <code>better-sqlite3</code>, <code>ws</code> and <code>zustand</code>. Running <code>kuza integrate</code> on a candidate or planned entry is refused. Files are written to <code>kuza/integrations/&lt;id&gt;/</code> and existing files are never overwritten silently. Guides live in <code>docs/integrations/</code>.</p>
    </section>

    <section class="panel" id="ai" data-search="${searchKey(
      "ai assistant agent openai anthropic openrouter ollama doctor env key agent init mode",
    )}">
      <h2><span class="num">17</span>AI assistant and agent</h2>
      <h3>Interactive Kuza console</h3>
      <p>Run <code>kuza</code> or <code>npx kuza</code> to open the console. Enter Kuza code directly or use these commands inside the console.</p>
      <div class="table-wrap"><table><tbody>
        <tr><td><code>/help</code></td><td>Show console commands.</td></tr>
        <tr><td><code>/commands backend</code></td><td>Search language commands by name or category.</td></tr>
        <tr><td><code>/cli</code></td><td>Show project actions. Run <code>/dev</code>, <code>/build</code>, <code>/check</code>, <code>/integrations</code> or <code>/docs</code> from the console.</td></tr>
        <tr><td><code>/examples</code></td><td>List examples. Run one with <code>/examples run hello</code>.</td></tr>
        <tr><td><code>/ai</code></td><td>Toggle AI mode for plain text.</td></tr>
        <tr><td><code>/ai explain server.kuza</code></td><td>Ask the configured AI about the project.</td></tr>
        <tr><td><code>/agent fix the build</code></td><td>Ask the coding agent to edit and check files.</td></tr>
        <tr><td><code>/mode engineering</code></td><td>Change the agent behavior. Other modes are precise and creative.</td></tr>
        <tr><td><code>/clear</code></td><td>Clear the console and reset its code session.</td></tr>
        <tr><td><code>/lang en</code> · <code>/theme dark</code></td><td>Set the interface language or theme.</td></tr>
        <tr><td><code>/exit</code></td><td>Leave the console.</td></tr>
      </tbody></table></div>
      <p>AI features are optional. The compiler, CLI, dev server, build and docs work without any key or network access. Configure a provider only when you want <code>kuza ai</code> or <code>kuza agent</code>.</p>
      <pre><code>npx kuza ai --doctor
npx kuza agent --doctor
npx kuza ai "explain main.kuza"
npx kuza agent "add a pricing section and check it"
npx kuza agent --init
npx kuza agent --mode precise "fix the build"</code></pre>
      <h3>Provider configuration</h3>
      <p>Create a local <code>.env</code> file and configure one provider. The key is read from the environment and <code>.env</code> is ignored by git. Keep keys out of source control.</p>
      <pre><code># OpenAI-compatible provider
KUZA_AI_PROVIDER=openai
KUZA_AI_KEY=sk-...
KUZA_AI_MODEL=gpt-4o-mini
# Optional custom endpoint: OpenRouter, Groq, Ollama, Freebuff...
# KUZA_AI_BASE_URL=https://openrouter.ai/api/v1

# Anthropic
# KUZA_AI_PROVIDER=anthropic
# ANTHROPIC_API_KEY=sk-ant-...
# KUZA_AI_MODEL=claude-3-5-sonnet-latest</code></pre>
      <p><code>kuza agent</code> reads your project, searches files, patches code, installs packages, fetches allowed hosts and runs checks. It follows <code>AGENTS.md</code>, <code>KUZA.md</code> or <code>CLAUDE.md</code>, stays inside the project, never touches <code>.env</code>, and asks for confirmation before writes unless <code>--yes</code> is passed. <code>kuza agent --init</code> creates project rules; <code>--print-prompt</code> shows the generated system prompt.</p>
      <div class="callout"><strong>No AI required:</strong> <code>kuza ai --doctor</code> and <code>kuza agent --doctor</code> diagnose missing keys, provider settings and project context without making a network request.</div>
    </section>

    <section class="panel" id="config" data-search="${searchKey(
      "configuration plugins kuza config js env hooks oncompile onbuild onrun environment",
    )}">
      <h2><span class="num">18</span>Configuration and plugins</h2>
      <p>Project plugins live in <code>kuza.config.js</code>. They can add custom commands and run hooks around compilation, building and execution.</p>
      <pre><code>export default {
  commands: {
    hello: () =&gt; console.log("Hello from a plugin command"),
  },
  plugins: [
    {
      name: "example",
      onCompile: (code, file) =&gt; code,
      onBuild: (result) =&gt; result,
      onRun: (result) =&gt; result,
    },
  ],
};</code></pre>
      <p class="small muted">Environment variables for AI routing and limits are documented in <code>.env.example</code> and used only by the AI features. Standard Node variables such as <code>PORT</code> are read with <code>env</code> inside Kuza programs.</p>
    </section>

    <section class="panel" id="verify" data-search="${searchKey(
      "verify check build test diagnostics doctor troubleshooting errors deployment dist",
    )}">
      <h2><span class="num">19</span>Check, build and verify</h2>
      <ul class="small muted">
        <li><code>npx kuza check</code> compiles every <code>.kuza</code> file and prints diagnostics with file and line positions.</li>
        <li><code>npx kuza build</code> writes the static site (or server bundle) to <code>dist/</code>.</li>
        <li><code>npx kuza types &lt;file.kuza&gt;</code> validates generated declarations.</li>
        <li><code>npx kuza inspect</code> checks installed integration versions, missing dependencies and recommendations.</li>
        <li><code>npx kuza doctor</code> finds stale global installs and PATH conflicts.</li>
        <li><code>npx kuza ai --doctor</code> and <code>npx kuza agent --doctor</code> diagnose optional AI configuration.</li>
      </ul>
      <pre><code>npx kuza check
npx kuza build
npx kuza integrations --status verified
npx kuza doctor</code></pre>
      <div class="callout">Run commands from the project root. If a newly installed global command is missing, use <code>npx kuza ...</code> or fix PATH as reported by <code>kuza doctor</code>.</div>
    </section>

    <section class="panel" id="commands" data-keep data-search="${searchKey(
      "built-in command reference commands syntax examples search",
    )}">
      <h2><span class="num">20</span>Built-in command reference</h2>
      <p>${commandCount} built-in commands generated from the installed <code>kuza-core</code>. Use the search box in the sidebar or the field below. Multiple words are combined with AND, so <code>json parse</code> finds commands matching both.</p>
      <div class="chips">${categoryChips}</div>
      <div class="commands-toolbar">
        <input id="q-inline" type="search" placeholder="Filter commands, structures, keywords and sections" autocomplete="off" spellcheck="false" aria-label="Filter reference" />
        <p class="hint">Shortcut: <kbd>/</kbd> focuses search, <kbd>Esc</kbd> clears it. Results update instantly; no network request is made.</p>
      </div>
      <div class="empty" id="empty">No section, command, structure or keyword matches your search. Try a shorter word or clear the field.</div>
    </section>

    ${categoriesHtml}

    <p class="footer-note">Generated by Kuza ${escapeHtml(VERSION)}. Command and structure text comes from the bundled English overlay; source definitions live in <code>packages/core/commands.json</code>. This page contains no remote scripts and works offline.</p>
  </main>
</div>
<script>
(function () {
  "use strict";
  var q = document.getElementById("q");
  var qInline = document.getElementById("q-inline");
  var status = document.getElementById("search-status");
  var empty = document.getElementById("empty");
  var sidebar = document.getElementById("sidebar");
  var toggle = document.getElementById("nav-toggle");
  var units = Array.prototype.slice.call(document.querySelectorAll("[data-search]"));
  var cats = Array.prototype.slice.call(document.querySelectorAll("[data-cat]"));
  var defaultStatus = "${commandCount} commands, ${structureCount} structures, ${keywordCount} keywords";

  function setQuery(value) {
    if (q && q.value !== value) q.value = value;
    if (qInline && qInline.value !== value) qInline.value = value;
    apply(value);
  }

  function apply(raw) {
    var terms = String(raw || "").trim().toLowerCase().split(/\\s+/).filter(Boolean);
    var visible = 0;
    units.forEach(function (el) {
      var text = el.getAttribute("data-search") || "";
      var show = terms.every(function (term) { return text.indexOf(term) !== -1; });
      if (el.hasAttribute("data-keep")) show = true;
      el.classList.toggle("search-hidden", !show);
      if (!el.classList.contains("panel") && !el.hasAttribute("data-keep") && show) visible += 1;
    });
    cats.forEach(function (cat) {
      var any = Array.prototype.slice.call(cat.querySelectorAll(".cmd")).some(function (cmd) {
        return !cmd.classList.contains("search-hidden");
      });
      cat.classList.toggle("search-hidden", terms.length > 0 && !any);
      if (terms.length === 0) cat.classList.remove("search-hidden");
    });
    if (empty) empty.classList.toggle("show", terms.length > 0 && visible === 0);
    if (status) {
      status.textContent = terms.length
        ? (visible === 0 ? "No matches" : visible + (visible === 1 ? " match" : " matches") + " for \\"" + raw.trim() + "\\"")
        : defaultStatus;
    }
  }

  function onInput(event) {
    setQuery(event.target.value);
  }
  if (q) q.addEventListener("input", onInput);
  if (qInline) qInline.addEventListener("input", onInput);

  document.addEventListener("keydown", function (event) {
    var tag = (event.target && event.target.tagName) || "";
    var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (event.key === "/" && !typing) {
      event.preventDefault();
      if (sidebar) sidebar.classList.add("open");
      if (toggle) toggle.setAttribute("aria-expanded", "true");
      if (q) q.focus();
    }
    if (event.key === "Escape" && (q === document.activeElement || qInline === document.activeElement)) {
      setQuery("");
    }
  });

  if (toggle && sidebar) {
    toggle.addEventListener("click", function () {
      var open = sidebar.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    sidebar.addEventListener("click", function (event) {
      if (event.target.closest && event.target.closest("nav a") && window.innerWidth <= 940) {
        sidebar.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  var navLinks = Array.prototype.slice.call(document.querySelectorAll("#sidebar-nav a[data-nav]"));
  var targets = navLinks.map(function (link) {
    return { link: link, section: document.getElementById(link.getAttribute("data-nav")) };
  }).filter(function (item) { return item.section; });

  function setActive() {
    if (!targets.length) return;
    var current = targets[0];
    var y = window.scrollY + 130;
    for (var i = 0; i < targets.length; i += 1) {
      if (targets[i].section.offsetTop <= y) current = targets[i];
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = targets[targets.length - 1];
    }
    targets.forEach(function (item) {
      if (item === current) item.link.setAttribute("aria-current", "true");
      else item.link.removeAttribute("aria-current");
    });
  }
  var scheduled = false;
  window.addEventListener("scroll", function () {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function () {
      scheduled = false;
      setActive();
    });
  }, { passive: true });
  window.addEventListener("resize", setActive);
  setActive();
})();
</script>
</body>
</html>`;
}
