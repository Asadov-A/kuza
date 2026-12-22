/**
 * Обнаружение и применение сторонних адаптеров Kuza (Adapter SDK).
 *
 * Адаптер — это обычный объект/JSON, прошедший `validateAdapter` из kuza-core.
 * Kuza не сканирует произвольные пакеты node_modules: адаптеры подключаются
 * явно через:
 *   - package.json → "kuza": { "adapters": ["..."] }
 *   - kuza.adapters.json / kuza.adapters.mjs в корне проекта
 *   - каталоги adapters/ и kuza/adapters/ (*.adapter.json|mjs|js)
 *   - переменную окружения KUZA_ADAPTERS (пути через разделитель ОС или запятую)
 */

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  checkAdapterCompatibility,
  createAdapterContext,
  satisfiesVersionRange,
  validateAdapter,
  type AdapterCompatibilityReport,
  type AdapterIssue,
  type KuzaAdapter,
} from "kuza-core";

/**
 * Предсказуемый жизненный цикл адаптера:
 *   1. discover   — явные источники (конфиг/файлы/env/пакеты)
 *   2. validate   — контракт Adapter SDK
 *   3. compatibility — версии Kuza/Node/рантайм-возможности
 *   4. dependencies  — пакет адаптера объявлен/установлен
 *   5. conflicts     — дубликаты id и пересечения файлов
 *   6. apply-files   — запись файлов (без перезаписи без force)
 *   7. setup-hook    — hooks.setup после успешной записи
 */
export const ADAPTER_LIFECYCLE = [
  "discover",
  "validate",
  "compatibility",
  "dependencies",
  "conflicts",
  "apply-files",
  "setup-hook",
] as const;

export interface DiscoveredAdapter {
  source: string;
  valid: boolean;
  errors: AdapterIssue[];
  warnings: AdapterIssue[];
  adapter?: KuzaAdapter;
  compatibility?: AdapterCompatibilityReport;
  /** Пакет адаптера не объявлен/не установлен или версия вне диапазона. */
  dependencyIssues: AdapterIssue[];
  /** Дубликаты id и конфликтующие файлы между адаптерами. */
  conflicts: string[];
}

export interface AdapterApplyResult {
  ok: boolean;
  adapterId?: string;
  created: string[];
  skipped: string[];
  errors: string[];
  dryRun: boolean;
  message?: string;
}

function adapterFileCandidates(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const entries = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(dir, entry.name))
    .filter((path) => /\.(adapter\.)?(json|mjs|js)$/i.test(path) && !path.endsWith("package.json"));
  return entries.sort();
}

function jsonAdapterEntries(parsed: unknown): unknown[] {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === "object" && Array.isArray((parsed as { adapters?: unknown[] }).adapters)) {
    return (parsed as { adapters: unknown[] }).adapters;
  }
  return [parsed];
}

async function moduleAdapterEntries(path: string): Promise<unknown[]> {
  const url = `${pathToFileURL(path).href}?t=${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const loaded = (await import(url)) as { default?: unknown; adapters?: unknown[]; adapter?: unknown };
  if (Array.isArray(loaded.adapters)) return loaded.adapters;
  if (Array.isArray(loaded.default)) return loaded.default as unknown[];
  if (loaded.adapter !== undefined) return [loaded.adapter];
  if (loaded.default !== undefined) return [loaded.default];
  return [];
}

function registerAdapter(
  raw: unknown,
  source: string,
  projectDir: string,
  results: DiscoveredAdapter[],
  seen: Set<string>,
): void {
  const validation = validateAdapter(raw);
  const entry: DiscoveredAdapter = {
    source,
    valid: validation.valid,
    errors: validation.errors,
    warnings: validation.warnings,
    dependencyIssues: [],
    conflicts: [],
  };
  if (validation.valid && validation.adapter) {
    entry.adapter = validation.adapter;
    entry.compatibility = checkAdapterCompatibility(validation.adapter);
    const key = `${source}#${validation.adapter.id}`;
    if (seen.has(key)) return;
    seen.add(key);
  }
  results.push(entry);
}

/** Проверить, что пакет адаптера объявлен/установлен и версия подходит. */
function checkAdapterDependencies(adapter: KuzaAdapter, root: string): AdapterIssue[] {
  const issues: AdapterIssue[] = [];
  const name = adapter.package.name;
  let declared: string | undefined;
  const manifestPath = join(root, "package.json");
  if (existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
        peerDependencies?: Record<string, string>;
        optionalDependencies?: Record<string, string>;
      };
      declared =
        manifest.dependencies?.[name] ??
        manifest.devDependencies?.[name] ??
        manifest.peerDependencies?.[name] ??
        manifest.optionalDependencies?.[name];
    } catch {
      /* сломанный package.json не скрываем: о нём сообщает inspect */
    }
  }
  let installed: string | undefined;
  const installedPath = join(root, "node_modules", ...name.split("/"), "package.json");
  if (existsSync(installedPath)) {
    try {
      installed = (JSON.parse(readFileSync(installedPath, "utf8")) as { version?: string }).version;
    } catch {
      /* нечитаемый package.json пакета */
    }
  }
  if (!declared && !installed) {
    if (!adapter.package.optional) {
      issues.push({
        path: "package.name",
        message: `package ${name} is not declared and not installed (npm install ${name})`,
        severity: "error",
      });
    }
    return issues;
  }
  if (!installed) {
    issues.push({
      path: "package.name",
      message: `${name} is declared (${declared}) but is not installed in node_modules`,
      severity: "error",
    });
    return issues;
  }
  const range = adapter.package.range ?? declared;
  if (range && !satisfiesVersionRange(installed, range)) {
    issues.push({
      path: "package.range",
      message: `${name}@${installed} is outside the adapter range ${range}`,
      severity: "warning",
    });
  }
  if (adapter.package.testedWith && installed !== adapter.package.testedWith) {
    issues.push({
      path: "package.testedWith",
      message: `${name}@${installed} differs from the tested version ${adapter.package.testedWith}`,
      severity: "warning",
    });
  }
  return issues;
}

/** Развернуть простой glob (`adapters/*.json`) детерминированно, без сканирования всего дерева. */
function expandSimpleGlob(path: string): string[] {
  if (!path.includes("*")) return [path];
  const dir = dirname(path);
  const pattern = basename(path);
  if (!existsSync(dir) || pattern.includes("/") || pattern.includes("\\")) return [];
  const regex = new RegExp(
    "^" + pattern.split("*").map((part: string) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$",
  );
  return readdirSync(dir)
    .filter((name) => regex.test(name))
    .map((name) => join(dir, name));
}

/**
 * Явно объявленный npm-пакет-адаптер: читаем только его package.json,
 * без сканирования node_modules. Пакет должен быть назван в конфигурации.
 */
function packageAdapterSources(spec: string, root: string): string[] {
  const packageDir = join(root, "node_modules", ...spec.split("/"));
  const manifestPath = join(packageDir, "package.json");
  if (!existsSync(manifestPath)) return [];
  let manifest: { kuza?: { adapters?: string | string[]; adapter?: string } } = {};
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as typeof manifest;
  } catch {
    return [];
  }
  const declared = manifest.kuza?.adapters ?? manifest.kuza?.adapter;
  const list = typeof declared === "string" ? [declared] : Array.isArray(declared) ? declared : [];
  if (list.length === 0) return [];
  return list
    .filter((item): item is string => typeof item === "string")
    .flatMap((item) => expandSimpleGlob(resolve(packageDir, item)))
    .filter((item) => existsSync(item));
}

/** Найти все адаптеры, объявленные в проекте/окружении. */
export async function discoverAdapters(projectDir = process.cwd(), env = process.env): Promise<DiscoveredAdapter[]> {
  const root = resolve(projectDir);
  const sources: string[] = [];
  const addSource = (path: string) => {
    const trimmed = path.trim().replace(/^"|"$/g, "");
    if (!trimmed) return;
    const isBareSpecifier =
      !trimmed.startsWith(".") && !trimmed.startsWith("~") && !isAbsolute(trimmed) && !/^[A-Za-z]:/.test(trimmed);
    const candidates = isBareSpecifier
      ? packageAdapterSources(trimmed, root)
      : expandSimpleGlob(isAbsolute(trimmed) ? trimmed : resolve(root, trimmed));
    for (const candidate of candidates) {
      if (!sources.includes(candidate) && existsSync(candidate)) sources.push(candidate);
    }
  };

  // Явные пути из окружения.
  const envPaths = env.KUZA_ADAPTERS;
  if (envPaths) {
    for (const item of envPaths.split(new RegExp(`[${process.platform === "win32" ? ";" : ":"},]`))) {
      addSource(item);
    }
  }

  // package.json → kuza.adapters
  const manifestPath = join(root, "package.json");
  if (existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
        kuza?: { adapters?: string | string[] };
      };
      const declared = manifest.kuza?.adapters;
      if (typeof declared === "string") addSource(declared);
      else if (Array.isArray(declared)) for (const path of declared) if (typeof path === "string") addSource(path);
    } catch {
      /* некорректный package.json обработает install/diagnose */
    }
  }

  for (const name of ["kuza.adapters.json", "kuza.adapters.mjs", "kuza.adapters.js"]) {
    addSource(join(root, name));
  }
  for (const dirName of ["adapters", "kuza/adapters"]) {
    for (const candidate of adapterFileCandidates(join(root, dirName))) addSource(candidate);
  }

  const results: DiscoveredAdapter[] = [];
  const seen = new Set<string>();
  for (const source of sources) {
    let stat;
    try {
      stat = statSync(source);
    } catch {
      continue;
    }
    const files = stat.isDirectory()
      ? readdirSync(source)
          .map((name) => join(source, name))
          .filter((path) => /\.(adapter\.)?(json|mjs|js)$/i.test(path))
      : [source];
    for (const file of files) {
      const extension = extname(file).toLowerCase();
      if (extension === ".json") {
        let parsed: unknown;
        try {
          parsed = JSON.parse(readFileSync(file, "utf8"));
        } catch (error) {
          results.push({
            source: file,
            valid: false,
            errors: [
              {
                path: "$",
                message: `failed to parse JSON: ${error instanceof Error ? error.message : String(error)}`,
                severity: "error",
              },
            ],
            warnings: [],
            dependencyIssues: [],
            conflicts: [],
          });
          continue;
        }
        for (const raw of jsonAdapterEntries(parsed)) registerAdapter(raw, file, root, results, seen);
      } else if (extension === ".mjs" || extension === ".js") {
        try {
          const entries = await moduleAdapterEntries(file);
          for (const raw of entries) registerAdapter(raw, file, root, results, seen);
        } catch (error) {
          results.push({
            source: file,
            valid: false,
            errors: [
              {
                path: "$",
                message: `failed to load adapter module: ${error instanceof Error ? error.message : String(error)}`,
                severity: "error",
              },
            ],
            warnings: [],
            dependencyIssues: [],
            conflicts: [],
          });
        }
      }
    }
  }

  // Жизненный цикл: после discover/validate/compatibility проверяем
  // зависимости и конфликты, чтобы `kuza adapters` показывал полную картину.
  const byId = new Map<string, DiscoveredAdapter>();
  const fileOwners = new Map<string, Array<{ entry: DiscoveredAdapter; content: string }>>();
  for (const entry of results) {
    if (!entry.valid || !entry.adapter) continue;
    entry.dependencyIssues = checkAdapterDependencies(entry.adapter, root);
    const existing = byId.get(entry.adapter.id);
    if (existing) {
      entry.conflicts.push(`id "${entry.adapter.id}" is already declared in ${existing.source}`);
    } else {
      byId.set(entry.adapter.id, entry);
    }
    const files = typeof entry.adapter.files === "function" ? [] : entry.adapter.files ?? [];
    for (const file of files) {
      const owners = fileOwners.get(file.path) ?? [];
      owners.push({ entry, content: file.content });
      fileOwners.set(file.path, owners);
    }
  }
  for (const [path, owners] of fileOwners) {
    if (owners.length < 2) continue;
    for (const owner of owners) {
      for (const other of owners) {
        if (other === owner || other.content === owner.content) continue;
        const message = `file "${path}" conflicts with adapter "${other.entry.adapter!.id}" (${other.entry.source})`;
        if (!owner.entry.conflicts.includes(message)) owner.entry.conflicts.push(message);
      }
    }
  }
  return results;
}

function safeAdapterPath(projectDir: string, adapterPath: string): string | null {
  if (
    !adapterPath ||
    adapterPath.startsWith("/") ||
    adapterPath.startsWith("\\") ||
    /^[A-Za-z]:/.test(adapterPath) ||
    adapterPath.split(/[\\/]/).includes("..")
  ) {
    return null;
  }
  const target = resolve(projectDir, adapterPath);
  const rel = relative(projectDir, target);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) return null;
  return target;
}

/** Применить адаптер: записать файлы (без перезаписи без force) и вызвать hooks.setup. */
export async function applyAdapter(
  adapter: KuzaAdapter,
  projectDir = process.cwd(),
  options: { force?: boolean; dryRun?: boolean } = {},
): Promise<AdapterApplyResult> {
  const validation = validateAdapter(adapter);
  const result: AdapterApplyResult = {
    ok: false,
    adapterId: typeof adapter?.id === "string" ? adapter.id : undefined,
    created: [],
    skipped: [],
    errors: validation.errors.map((issue) => `${issue.path}: ${issue.message}`),
    dryRun: !!options.dryRun,
  };
  if (!validation.valid || !validation.adapter) {
    result.message = "Adapter failed validation.";
    return result;
  }
  const compatibility = checkAdapterCompatibility(validation.adapter);
  if (!compatibility.compatible) {
    result.errors.push(
      ...compatibility.issues
        .filter((issue) => issue.severity === "error")
        .map((issue) => `${issue.path}: ${issue.message}`),
    );
    result.message = "Adapter is incompatible with the current environment.";
    return result;
  }

  const root = resolve(projectDir);
  const context = createAdapterContext(root);
  const files =
    typeof validation.adapter.files === "function"
      ? validation.adapter.files(context)
      : (validation.adapter.files ?? []);

  for (const file of files) {
    const target = safeAdapterPath(root, file.path);
    if (!target) {
      result.errors.push(`Unsafe adapter file path: ${file.path}`);
      continue;
    }
    if (existsSync(target)) {
      if (options.force) result.created.push(relative(root, target).replace(/\\/g, "/"));
      else result.skipped.push(relative(root, target).replace(/\\/g, "/"));
      continue;
    }
    result.created.push(relative(root, target).replace(/\\/g, "/"));
    if (!options.dryRun) {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, file.content, "utf8");
    }
  }

  if (result.errors.length === 0 && !options.dryRun && validation.adapter.hooks?.setup) {
    try {
      await validation.adapter.hooks.setup(context);
    } catch (error) {
      result.errors.push(`hooks.setup: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  result.ok = result.errors.length === 0;
  result.message = result.ok
    ? options.dryRun
      ? "Adapter apply check (dry run)."
      : "Adapter applied."
    : "Failed to apply adapter.";
  return result;
}

/** Загрузить .d.ts пакета из node_modules для диагностики типов. */
export function readPackageManifest(projectDir: string, packageName: string): Record<string, unknown> | null {
  const path = join(projectDir, "node_modules", ...packageName.split("/"), "package.json");
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function readDeclarationsFile(projectDir: string, packageName: string, target: string): string | null {
  const path = join(projectDir, "node_modules", ...packageName.split("/"), target);
  if (!existsSync(path)) return null;
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}
