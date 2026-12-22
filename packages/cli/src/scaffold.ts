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
import {
  CUSTOM_MODULES,
  INSTALL_MODES,
  TARGETS,
  planBaseFiles,
  resolveInstallConfig,
  templateNamesForModules,
  type InstallMode,
  type InstallModule,
  type ProjectTarget,
  type TemplateBundle,
} from "./project-plan.js";

export { INSTALL_MODES, CUSTOM_MODULES };
export type { InstallMode, InstallModule, ProjectTarget };

const TEMPLATES = new URL("../templates/", import.meta.url);

export interface InstallOptions {
  mode?: InstallMode | string;
  /** Development target: frontend | backend | mobile | fullstack | custom. */
  target?: string;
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
  target: ProjectTarget | null;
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

/** Load only the templates the selected modules need. Missing optional templates are empty. */
function loadTemplates(modules: InstallModule[]): TemplateBundle {
  const bundle: TemplateBundle = {};
  for (const name of templateNamesForModules(modules)) {
    try {
      bundle[name] = name.endsWith(".png")
        ? readFileSync(new URL(name, TEMPLATES)).toString("base64")
        : template(name);
    } catch {
      bundle[name] = "";
    }
  }
  return bundle;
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

function normalizeList(values: string[] | undefined): string[] {
  if (!values) return [];
  return values
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);
}

interface IntegrationPlan {
  definition: IntegrationDefinition;
  files: IntegrationFile[];
  dependencies: Record<string, string>;
  scripts: Record<string, string>;
}

function failedReport(
  base: Pick<
    InstallReport,
    "dryRun" | "dir" | "mode" | "target" | "detection" | "warnings"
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
  const detection = detectProject(dir);
  const dryRun = options.dryRun === true;
  const force = options.force === true;
  const warnings: string[] = [];
  const resolved = resolveInstallConfig({
    target: options.target,
    mode: options.mode,
    scriptOnly: options.scriptOnly,
    with: options.with,
    without: options.without,
  });
  const mode = resolved.mode;
  const targetName = resolved.target;
  const base = { dryRun, dir, detection, warnings };

  if (!resolved.ok) {
    return failedReport({ ...base, mode, target: targetName }, resolved.error ?? "Invalid project configuration.");
  }
  warnings.push(...resolved.warnings);

  if (detection.kind === "monorepo" && !options.allowRoot) {
    return failedReport(
      { ...base, mode, target: targetName },
      "Monorepo/workspace root detected — nothing was written. Run inside a workspace package, pass a target directory, or use --allow-root to override explicitly.",
    );
  }

  const integrationIds = normalizeList(options.integrations);
  const selectedIntegrations: IntegrationDefinition[] = [];
  for (const id of integrationIds) {
    const definition = findIntegration(id);
    if (!definition) {
      return failedReport({ ...base, mode, target: targetName }, `Unknown integration "${id}". Run "kuza integrations" to see available integrations.`);
    }
    if (definition.status !== "verified") {
      return failedReport(
        { ...base, mode, target: targetName },
        `Integration "${definition.id}" is ${definition.status}, not verified. It cannot be installed yet; see options or docs/integrations/README.md.`,
      );
    }
    if (!selectedIntegrations.some((item) => item.id === definition.id)) {
      selectedIntegrations.push(definition);
    }
  }

  if ((mode === "integration") && selectedIntegrations.length === 0) {
    return failedReport(
      { ...base, mode, target: targetName },
      "Integration mode requires --integration <id> (for example --integration zod).",
    );
  }

  let modules = new Set<InstallModule>(resolved.modules);
  // Historical behaviour: `kuza new .` in an existing (non-Kuza) project only
  // adds the dependency. An explicit target means the developer asked for a
  // concrete project shape, so its files are still planned.
  if (!targetName && mode === "standard" && detection.kind !== "empty") {
    modules = new Set<InstallModule>();
  }

  if (selectedIntegrations.length > 0) modules.add("integration");
  if (selectedIntegrations.length > 0 && !modules.has("integration")) {
    return failedReport(
      { ...base, mode, target: targetName },
      "Integrations were requested but the integration module was disabled with --without integration.",
    );
  }
  if (modules.has("page") && modules.has("script")) {
    return failedReport({ ...base, mode, target: targetName }, "Modules page and script cannot be combined: both create main.kuza.");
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

  const basePlan = planBaseFiles([...modules], {
    templates: loadTemplates([...modules]),
    packageName: packageName(dir),
    target: targetName,
    docsHtml: modules.has("docs") ? docsHtml() : "",
    agentTemplate: AGENTS_TEMPLATE,
  });

  const planned = new Map<string, { path: string; content: string; integration?: string }>();
  const addPlanned = (file: { path: string; content: string; integration?: string }): void => {
    if (!planned.has(file.path)) planned.set(file.path, file);
  };
  for (const file of basePlan.files) addPlanned(file);
  for (const integration of integrationPlans) {
    for (const file of integration.files) {
      addPlanned({ ...file, integration: integration.definition.id });
    }
  }

  // Существующий Kuza-проект в standard не трогаем вовсе (кроме явных режимов и --target).
  const preserveExistingKuza = detection.kind === "kuza" && mode === "standard" && !targetName;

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
        const content = relPath.endsWith(".png") ? Buffer.from(file.content, "base64") : file.content;
        writeFileSync(fullPath, content, { encoding: "utf8", flag: force ? "w" : "wx" });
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

    for (const [name, command] of Object.entries(basePlan.scripts)) addScript(name, command);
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
  } else if (targetName === "backend") {
    nextSteps.push("npm install", "npm run dev   # kuza serve server.kuza", "npx kuza integrate express   # optional");
  } else if (targetName === "fullstack") {
    nextSteps.push("npm install", "npm run dev   # frontend on http://localhost:5173", "npm run server   # HTTP API from server.kuza");
  } else if (targetName === "mobile") {
    nextSteps.push("npm install", "npm run dev   # open on a phone or device toolbar", "npm run build   # deployable PWA in dist/");
  } else if (modules.has("page") || modules.has("mobile") || mode === "script") {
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
  if (mode === "full" && detection.kind !== "empty" && !targetName) {
    nextSteps.push("npm run dev");
  }

  return {
    ok: true,
    dryRun,
    dir,
    mode,
    target: targetName,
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
  lines.push(
    `Detected: ${kind}${report.detection.frameworks.length ? ` [${report.detection.frameworks.join(", ")}]` : ""} (${report.dir})`,
  );
  lines.push(
    `Mode: ${report.mode}${report.target ? ` · target: ${report.target}` : ""}${report.dryRun ? " (dry run — nothing written)" : ""}`,
  );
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
