/**
 * Умная установка Kuza.
 *
 * Один генератор для `kuza new/init/create`, `kuza integrate` и postinstall:
 *   - пустой каталог (или только .git/README) получает стандартный опыт Kuza;
 *   - существующий проект получает только зависимость/конфигурацию/интеграции;
 *   - существующий Kuza-проект не перезаписывается;
 *   - корень monorepo не засоряется без явного разрешения;
 *   - режимы minimal / standard / full / integration / custom / script.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { docsHtml } from "./docs-html.js";
import { detectProject, type ProjectDetection } from "./detect.js";
import {
  findIntegration,
  integrationFiles,
  type IntegrationDefinition,
  type IntegrationFile,
} from "./integrations/index.js";
import { AGENTS_TEMPLATE } from "./kuza-knowledge.js";

const TEMPLATES = new URL("../templates/", import.meta.url);

const ENV_EXAMPLE = [
  "# Copy this file to .env and paste your key.",
  "# .env is already in .gitignore, so it will not be committed.",
  "",
  "# OpenAI (default)",
  "# KUZA_AI_PROVIDER=openai",
  "# KUZA_AI_KEY=sk-...",
  "# KUZA_AI_MODEL=gpt-4o-mini",
  "",
  "# OpenRouter / Groq / Ollama / Freebuff — any OpenAI-compatible API",
  "# KUZA_AI_PROVIDER=openai",
  "# KUZA_AI_KEY=your-provider-key",
  "# KUZA_AI_BASE_URL=https://openrouter.ai/api/v1",
  "# KUZA_AI_MODEL=openai/gpt-4o-mini",
  "",
  "# Anthropic Claude",
  "# KUZA_AI_PROVIDER=anthropic",
  "# ANTHROPIC_API_KEY=sk-ant-...",
  "# KUZA_AI_MODEL=claude-3-5-sonnet-latest",
  "",
  "# Agent routing and behavior (routing models come from env; provider defaults are fallback)",
  "# KUZA_AI_MODEL_SIMPLE=gpt-4o-mini",
  "# KUZA_AI_MODEL_COMPLEX=claude-3-5-sonnet-latest",
  "# KUZA_AI_FALLBACK_MODEL=openai/gpt-4o-mini",
  "# KUZA_AI_ROUTE=auto          # auto|simple|medium|complex|off",
  "# KUZA_AI_MODE=precise        # precise|creative|engineering",
  "# KUZA_AI_MAX_TOKENS=150000",
  "# KUZA_AI_MAX_STEPS=24",
  "# KUZA_AI_FETCH_HOSTS=example.com,raw.githubusercontent.com",
  "",
].join("\n");

const BASE_SCRIPTS: Record<string, string> = {
  dev: "kuza dev",
  start: "kuza dev",
  build: "kuza build",
  check: "kuza check",
};

export const INSTALL_MODES = [
  "minimal",
  "standard",
  "full",
  "integration",
  "custom",
  "script",
] as const;
export type InstallMode = (typeof INSTALL_MODES)[number];

export const CUSTOM_MODULES = [
  "page",
  "script",
  "docs",
  "agent",
  "env",
  "readme",
  "gitignore",
  "integration",
] as const;
export type InstallModule = (typeof CUSTOM_MODULES)[number];

export interface InstallOptions {
  mode?: InstallMode | string;
  /** Совместимость с `kuza new --script`: режим script. */
  scriptOnly?: boolean;
  force?: boolean;
  integrations?: string[];
  with?: string[];
  without?: string[];
  dryRun?: boolean;
  allowRoot?: boolean;
}

export interface AppliedIntegration {
  id: string;
  status: string;
  filesCreated: string[];
  filesSkipped: string[];
  dependencies: Record<string, string>;
  scripts: Record<string, string>;
}

export interface InstallReport {
  ok: boolean;
  dryRun: boolean;
  dir: string;
  mode: InstallMode;
  detection: ProjectDetection;
  created: string[];
  updated: string[];
  overwritten: string[];
  skipped: string[];
  dependenciesAdded: Record<string, string>;
  scriptsAdded: Record<string, string>;
  integrations: AppliedIntegration[];
  warnings: string[];
  nextSteps: string[];
  message?: string;
}

export interface UninstallReport {
  ok: boolean;
  dryRun: boolean;
  dir: string;
  removedDependency?: string;
  removedFrom?: "dependencies" | "devDependencies";
  filesKept: true;
  nextSteps: string[];
  message?: string;
}

function template(name: string): string {
  return readFileSync(new URL(name, TEMPLATES), "utf8");
}

function cliVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
      version?: string;
    };
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

function packageName(dir: string): string {
  const raw = basename(dir).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  return raw || "kuza-app";
}

function majorOf(spec: string): string | undefined {
  const match = /(\d+)/.exec(spec);
  return match ? match[1] : undefined;
}

function normalizeMode(value: string | undefined): InstallMode | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "smart" || normalized === "auto") return "standard";
  return (INSTALL_MODES as readonly string[]).includes(normalized)
    ? (normalized as InstallMode)
    : undefined;
}

function normalizeList(values: string[] | undefined): string[] {
  if (!values) return [];
  return values
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);
}

interface PlannedFile {
  path: string;
  content: string;
  integration?: string;
}

interface IntegrationPlan {
  definition: IntegrationDefinition;
  files: IntegrationFile[];
  dependencies: Record<string, string>;
  scripts: Record<string, string>;
}

function baseFiles(modules: Set<InstallModule>, dir: string): PlannedFile[] {
  const files: PlannedFile[] = [];
  if (modules.has("page")) {
    files.push({ path: "index.html", content: template("index.html") });
    files.push({ path: "public/favicon.svg", content: template("public/favicon.svg") });
    files.push({ path: "public/styles.css", content: template("public/styles.css") });
    files.push({ path: "main.kuza", content: template("main.kuza") });
  }
  if (modules.has("script")) {
    files.push({ path: "main.kuza", content: template("main-script.kuza") });
  }
  if (modules.has("docs")) {
    files.push({ path: "START.md", content: template("START.md") });
    files.push({ path: "public/docs.html", content: docsHtml() });
  }
  if (modules.has("agent")) files.push({ path: "AGENTS.md", content: AGENTS_TEMPLATE });
  if (modules.has("env")) files.push({ path: ".env.example", content: ENV_EXAMPLE });
  if (modules.has("readme")) {
    files.push({
      path: "README.md",
      content:
        `# ${packageName(dir)}\n\nA site built with Kuza.\n\n` +
        "```bash\nnpm install\nnpm run dev\n```\n\n" +
        "- `kuza docs` — open the local reference (public/docs.html) with every command.\n" +
        "- `START.md` — short getting-started guide.\n" +
        "- `.env.example` — AI setup example (copy it to `.env`).\n",
    });
  }
  if (modules.has("gitignore")) {
    files.push({ path: ".gitignore", content: "node_modules/\ndist/\n.env\n" });
  }
  return files;
}

function failedReport(
  base: Pick<
    InstallReport,
    "dryRun" | "dir" | "mode" | "detection" | "warnings"
  >,
  message: string,
): InstallReport {
  return {
    ...base,
    ok: false,
    created: [],
    updated: [],
    overwritten: [],
    skipped: [],
    dependenciesAdded: {},
    scriptsAdded: {},
    integrations: [],
    nextSteps: [],
    message,
  };
}

/**
 * Выполнить установку/инициализацию и вернуть подробный отчёт.
 * Никогда не перезаписывает существующие файлы без options.force.
 */
export function installProject(target: string | undefined, options: InstallOptions = {}): InstallReport {
  const dir = resolve(target ?? process.cwd());
  const rawMode = options.mode ?? (options.scriptOnly ? "script" : "standard");
  const mode = normalizeMode(String(rawMode));
  const detection = detectProject(dir);
  const dryRun = options.dryRun === true;
  const force = options.force === true;
  const warnings: string[] = [];
  const base = { dryRun, dir, detection, warnings };

  if (!mode) {
    return failedReport({ ...base, mode: "standard" }, `Unknown install mode "${String(rawMode)}". Use: ${INSTALL_MODES.join(", ")}.`);
  }

  if (detection.kind === "monorepo" && !options.allowRoot) {
    return failedReport(
      { ...base, mode },
      "Monorepo/workspace root detected — nothing was written. Run inside a workspace package, pass a target directory, or use --allow-root to override explicitly.",
    );
  }

  const integrationIds = normalizeList(options.integrations);
  const selectedIntegrations: IntegrationDefinition[] = [];
  for (const id of integrationIds) {
    const definition = findIntegration(id);
    if (!definition) {
      return failedReport({ ...base, mode }, `Unknown integration "${id}". Run "kuza integrations" to see available integrations.`);
    }
    if (definition.status !== "verified") {
      return failedReport(
        { ...base, mode },
        `Integration "${definition.id}" is ${definition.status}, not verified. It cannot be installed yet; see options or docs/integrations/README.md.`,
      );
    }
    if (!selectedIntegrations.some((item) => item.id === definition.id)) {
      selectedIntegrations.push(definition);
    }
  }

  const requestedWithout = normalizeList(options.without);
  const requestedWith = normalizeList(options.with);
  for (const name of [...requestedWith, ...requestedWithout]) {
    if (!(CUSTOM_MODULES as readonly string[]).includes(name)) {
      return failedReport(
        { ...base, mode },
        `Unknown module "${name}". Available modules: ${CUSTOM_MODULES.join(", ")}.`,
      );
    }
  }

  if ((mode === "integration") && selectedIntegrations.length === 0) {
    return failedReport(
      { ...base, mode },
      "Integration mode requires --integration <id> (for example --integration zod).",
    );
  }

  let modules = new Set<InstallModule>();
  if (mode === "standard") {
    if (detection.kind === "empty") {
      modules = new Set<InstallModule>(["page", "docs", "agent", "env", "readme", "gitignore"]);
    } else if (detection.kind === "kuza") {
      modules = new Set<InstallModule>();
    } else {
      // Существующий проект: только зависимость, без landing/docs/шаблонов.
      modules = new Set<InstallModule>();
    }
  } else if (mode === "full") {
    modules = new Set<InstallModule>(["page", "docs", "agent", "env", "readme", "gitignore"]);
  } else if (mode === "script") {
    modules = new Set<InstallModule>(["script"]);
  } else if (mode === "minimal") {
    modules = new Set<InstallModule>();
  } else if (mode === "integration") {
    modules = new Set<InstallModule>(["integration"]);
  } else if (mode === "custom") {
    if (requestedWith.length === 0) {
      return failedReport(
        { ...base, mode },
        `Custom mode requires --with <modules>. Available: ${CUSTOM_MODULES.join(", ")}.`,
      );
    }
    for (const name of requestedWith) modules.add(name as InstallModule);
  }

  if (selectedIntegrations.length > 0 && mode !== "custom" && !modules.has("integration")) {
    modules.add("integration");
  }
  if (mode === "custom" && selectedIntegrations.length > 0) {
    modules.add("integration");
  }
  for (const name of requestedWithout) modules.delete(name as InstallModule);
  if (selectedIntegrations.length > 0 && !modules.has("integration")) {
    return failedReport(
      { ...base, mode },
      "Integrations were requested but the integration module was disabled with --without integration.",
    );
  }
  if (modules.has("page") && modules.has("script")) {
    return failedReport({ ...base, mode }, "Modules page and script cannot be combined: both create main.kuza.");
  }

  // Планируем интеграции и их файлы/зависимости.
  const integrationPlans: IntegrationPlan[] = selectedIntegrations
    .filter(() => modules.has("integration"))
    .map((definition) => ({
      definition,
      files: integrationFiles(definition, { detection }),
      dependencies: { ...(definition.dependencies ?? {}) },
      scripts: { ...(definition.scripts ?? {}) },
    }));

  const planned = new Map<string, PlannedFile>();
  const addPlanned = (file: PlannedFile): void => {
    if (!planned.has(file.path)) planned.set(file.path, file);
  };
  for (const file of baseFiles(modules, dir)) addPlanned(file);
  for (const integration of integrationPlans) {
    for (const file of integration.files) {
      addPlanned({ ...file, integration: integration.definition.id });
    }
  }

  // Существующий Kuza-проект в standard не трогаем вовсе (кроме явных режимов).
  const preserveExistingKuza = detection.kind === "kuza" && mode === "standard";

  const created: string[] = [];
  const updated: string[] = [];
  const overwritten: string[] = [];
  const skipped: string[] = [];
  const warningsSet = new Set(warnings);
  const nextSteps: string[] = [];
  const appliedIntegrations: AppliedIntegration[] = integrationPlans.map((plan) => ({
    id: plan.definition.id,
    status: plan.definition.status,
    filesCreated: [],
    filesSkipped: [],
    dependencies: {},
    scripts: {},
  }));

  if (!preserveExistingKuza) {
    for (const [relPath, file] of planned) {
      const fullPath = join(dir, relPath);
      const exists = existsSync(fullPath);
      const targetIntegration = file.integration
        ? appliedIntegrations.find((item) => item.id === file.integration)
        : undefined;
      if (exists && !force) {
        skipped.push(relPath);
        targetIntegration?.filesSkipped.push(relPath);
        continue;
      }
      if (!dryRun) {
        mkdirSync(dirname(fullPath), { recursive: true });
        writeFileSync(fullPath, file.content, { encoding: "utf8", flag: force ? "w" : "wx" });
      }
      if (exists) {
        overwritten.push(relPath);
        if (targetIntegration) targetIntegration.filesCreated.push(relPath);
      } else {
        created.push(relPath);
        targetIntegration?.filesCreated.push(relPath);
      }
    }
  }

  // Пакетный манифест.
  const packagePath = join(dir, "package.json");
  const packageExists = existsSync(packagePath);
  const freshEmpty = detection.kind === "empty" && !preserveExistingKuza;
  let packageData: Record<string, unknown> | undefined;
  if (packageExists) {
    try {
      packageData = JSON.parse(readFileSync(packagePath, "utf8")) as Record<string, unknown>;
    } catch {
      warningsSet.add("package.json is not valid JSON — package.json was not changed");
      packageData = undefined;
    }
  } else {
    packageData = {};
  }

  const dependenciesAdded: Record<string, string> = {};
  const scriptsAdded: Record<string, string> = {};
  let packageChanged = false;

  if (packageData && !preserveExistingKuza) {
    if (!packageExists || freshEmpty) {
      if (!packageData.name) {
        packageData.name = packageName(dir);
        packageChanged = true;
      }
      if (!packageData.private) {
        packageData.private = true;
        packageChanged = true;
      }
      if (!packageData.type) {
        packageData.type = "module";
        packageChanged = true;
      }
    }

    const deps = {...((packageData.dependencies as Record<string, string> | undefined) ?? {})};
    const devDeps = {...((packageData.devDependencies as Record<string, string> | undefined) ?? {})};
    const existingDeps = (name: string): string | undefined => deps[name] ?? devDeps[name];
    const addDependency = (name: string, spec: string, requiredBy?: string): void => {
      const existing = existingDeps(name);
      if (existing) {
        const expectedMajor = majorOf(spec);
        const actualMajor = majorOf(existing);
        if (expectedMajor && actualMajor && expectedMajor !== actualMajor) {
          warningsSet.add(
            `${name} is already declared as "${existing}"${requiredBy ? ` (${requiredBy})` : ""}; tested with ${spec} — verify compatibility.`,
          );
        }
        return;
      }
      deps[name] = spec;
      dependenciesAdded[name] = spec;
      packageChanged = true;
      if (requiredBy) {
        const applied = appliedIntegrations.find((item) => item.id === requiredBy);
        if (applied) applied.dependencies[name] = spec;
      }
    };

    if (!preserveExistingKuza) {
      addDependency("kuza-lang", `^${cliVersion()}`);
    }

    for (const plan of integrationPlans) {
      for (const [name, spec] of Object.entries(plan.dependencies)) {
        addDependency(name, spec, plan.definition.id);
      }
    }

    const scripts = {...((packageData.scripts as Record<string, string> | undefined) ?? {})};
    const addScript = (name: string, command: string, integrationId?: string): void => {
      if (typeof scripts[name] === "string" && scripts[name]!.trim().length > 0) {
        if (scripts[name] !== command && integrationId) {
          warningsSet.add(
            `Script "${name}" already exists ("${scripts[name]}") — preserved instead of "${command}".`,
          );
        }
        return;
      }
      scripts[name] = command;
      scriptsAdded[name] = command;
      packageChanged = true;
      if (integrationId) {
        const applied = appliedIntegrations.find((item) => item.id === integrationId);
        if (applied) applied.scripts[name] = command;
      }
    };

    const wantsBaseScripts =
      modules.has("page") ||
      modules.has("script") ||
      (freshEmpty && ["standard", "full", "script"].includes(mode)) ||
      mode === "full" ||
      mode === "script";
    if (wantsBaseScripts) {
      for (const [name, command] of Object.entries(BASE_SCRIPTS)) addScript(name, command);
    }
    for (const plan of integrationPlans) {
      for (const [name, command] of Object.entries(plan.scripts)) {
        addScript(name, command, plan.definition.id);
      }
    }

    if (Object.keys(deps).length > 0) packageData.dependencies = deps;
    if (Object.keys(scripts).length > 0) packageData.scripts = scripts;

    if (packageChanged) {
      if (!dryRun) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(packagePath, JSON.stringify(packageData, null, 2) + "\n", "utf8");
      }
      if (packageExists) updated.push("package.json");
      else created.push("package.json");
    }
  }

  // Следующие шаги и сообщения.
  const existingIntegrationPlans = integrationPlans;
  if (preserveExistingKuza) {
    warningsSet.add(
      `Existing Kuza project detected (${detection.kuzaMarkers.slice(0, 3).join(", ")}) — no scaffold files were changed. Use --mode full to fill missing files or --force to overwrite.`,
    );
    nextSteps.push("npx kuza check", "npm run dev");
  } else if (detection.kind === "existing" && mode === "standard" && modules.size === 0) {
    warningsSet.add(
      `Existing project detected (${detection.frameworks.concat(detection.languages).join(", ") || detection.markers.slice(0, 3).join(", ") || "project markers"}) — no landing page or docs were created.`,
    );
    nextSteps.push("npm install", "npx kuza check", "npx kuza integrate <id>   # optional verified integration");
  } else if (mode === "minimal") {
    nextSteps.push("npm install", "npx kuza run <file>.kuza");
  } else if (modules.has("page") || mode === "script") {
    nextSteps.push("npm install", mode === "script" ? "npx kuza run main.kuza" : "npm run dev");
  } else if (existingIntegrationPlans.length > 0 && modules.size === 1) {
    nextSteps.push("npm install");
    for (const integration of existingIntegrationPlans) {
      for (const step of integration.definition.nextSteps ?? []) {
        if (step !== "npm install" && !nextSteps.includes(step)) nextSteps.push(step);
      }
    }
  } else {
    nextSteps.push("npm install", "npx kuza check");
  }
  if (mode === "full" && detection.kind !== "empty") {
    nextSteps.push("npm run dev");
  }

  return {
    ok: true,
    dryRun,
    dir,
    mode,
    detection,
    created: created.sort(),
    updated: updated.sort(),
    overwritten: overwritten.sort(),
    skipped: skipped.sort(),
    dependenciesAdded,
    scriptsAdded,
    integrations: appliedIntegrations,
    warnings: [...warningsSet],
    nextSteps: [...new Set(nextSteps)],
    message:
      preserveExistingKuza
        ? "Existing Kuza project preserved."
        : dryRun
          ? "Dry run — no files were written."
          : undefined,
  };
}

/** Совместимый API: вернуть список созданных/перезаписанных файлов. */
export function scaffoldProject(target: string | undefined, options: InstallOptions = {}): string[] {
  const report = installProject(target, options);
  if (!report.ok) return [];
  return [...report.created, ...report.overwritten].sort();
}

/** Безопасное удаление зависимости Kuza из package.json (файлы пользователя остаются). */
export function uninstallProject(target: string | undefined, options: { dryRun?: boolean } = {}): UninstallReport {
  const dir = resolve(target ?? process.cwd());
  const dryRun = options.dryRun === true;
  const packagePath = join(dir, "package.json");
  if (!existsSync(packagePath)) {
    return {
      ok: false,
      dryRun,
      dir,
      filesKept: true,
      nextSteps: [],
      message: "No package.json found in this directory.",
    };
  }
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(readFileSync(packagePath, "utf8")) as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      dryRun,
      dir,
      filesKept: true,
      nextSteps: [],
      message: "package.json is not valid JSON — nothing was changed.",
    };
  }
  let removedFrom: "dependencies" | "devDependencies" | undefined;
  for (const field of ["dependencies", "devDependencies"] as const) {
    const deps = data[field];
    if (deps && typeof deps === "object" && !Array.isArray(deps) && "kuza-lang" in (deps as object)) {
      delete (deps as Record<string, unknown>)["kuza-lang"];
      if (Object.keys(deps as Record<string, unknown>).length === 0) delete data[field];
      removedFrom = field;
      break;
    }
  }
  if (!removedFrom) {
    return {
      ok: true,
      dryRun,
      dir,
      filesKept: true,
      nextSteps: [],
      message: "kuza-lang is not listed in package.json — nothing to remove.",
    };
  }
  if (!dryRun) writeFileSync(packagePath, JSON.stringify(data, null, 2) + "\n", "utf8");
  return {
    ok: true,
    dryRun,
    dir,
    removedDependency: "kuza-lang",
    removedFrom,
    filesKept: true,
    nextSteps: [
      "npm install   # refresh lockfile and node_modules after removing the dependency",
      "Generated .kuza/.md/docs files were intentionally left untouched; delete only what you no longer need.",
    ],
  };
}

export function formatInstallReport(report: InstallReport): string {
  const lines: string[] = [];
  if (!report.ok) {
    lines.push(`Kuza install failed: ${report.message ?? "unknown error"}`);
    return lines.join("\n");
  }
  const kind = report.detection.kind;
  lines.push(`Detected: ${kind}${report.detection.frameworks.length ? ` [${report.detection.frameworks.join(", ")}]` : ""} (${report.dir})`);
  lines.push(`Mode: ${report.mode}${report.dryRun ? " (dry run — nothing written)" : ""}`);
  if (report.created.length) lines.push(`Created: ${report.created.join(", ")}`);
  if (report.updated.length) lines.push(`Updated: ${report.updated.join(", ")}`);
  if (report.overwritten.length) lines.push(`Overwritten (--force): ${report.overwritten.join(", ")}`);
  if (report.skipped.length) lines.push(`Skipped (already exist): ${report.skipped.join(", ")}`);
  if (Object.keys(report.dependenciesAdded).length) {
    lines.push(
      `Dependencies added: ${Object.entries(report.dependenciesAdded)
        .map(([name, spec]) => `${name}@${spec}`)
        .join(", ")}`,
    );
  }
  if (Object.keys(report.scriptsAdded).length) {
    lines.push(
      `Scripts added: ${Object.entries(report.scriptsAdded)
        .map(([name, command]) => `${name}: ${command}`)
        .join("; ")}`,
    );
  }
  for (const integration of report.integrations) {
    lines.push(
      `Integration: ${integration.id} (${integration.status}) — created ${integration.filesCreated.length}, skipped ${integration.filesSkipped.length}`,
    );
  }
  for (const warning of report.warnings) lines.push(`Warning: ${warning}`);
  if (report.message) lines.push(report.message);
  if (report.nextSteps.length) lines.push(`Next: ${report.nextSteps.join("; ")}`);
  return lines.join("\n");
}
