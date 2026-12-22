/**
 * Универсальная совместимость пакетов (без привязки к конкретным библиотекам).
 *
 * Здесь собраны чистые функции, которые использует CLI (диагностика,
 * разрешение package.json/exports/.d.ts) и рантайм (разворачивание
 * CommonJS/ESM/default/namespace-экспортов). Ни одна функция не знает имён
 * конкретных npm-пакетов: поддержка появляется из их package.json и формы
 * экспорта.
 */

export const ADAPTER_API_VERSION = 1;

export type ModuleKind =
  | "esm"
  | "cjs"
  | "mixed"
  | "default-function"
  | "default-object"
  | "default-primitive"
  | "named-only"
  | "empty";

export interface ModuleShape {
  kind: ModuleKind;
  hasDefault: boolean;
  defaultType: "function" | "object" | "primitive" | "undefined";
  namedExports: string[];
  /** Все именованные экспорты уже есть как свойства default-значения. */
  defaultCoversNamed: boolean;
  callable: boolean;
}

export type InteropMode = "auto" | "default" | "namespace" | "named";

export interface InteropResult {
  value: unknown;
  shape: ModuleShape;
  strategy: "default" | "namespace";
}

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return (typeof value === "object" && value !== null) || typeof value === "function";
}

function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

/** Классифицировать результат import()/require() без магии конкретных пакетов. */
export function classifyModule(loaded: unknown): ModuleShape {
  const namedExports = isObjectLike(loaded)
    ? Object.keys(loaded).filter(
        (key) => key !== "default" && key !== "__esModule" && key !== "module.exports",
      )
    : [];
  const hasDefault = isObjectLike(loaded) && "default" in loaded;
  const fallback = hasDefault ? (loaded as Record<string, unknown>).default : undefined;
  const defaultType: ModuleShape["defaultType"] =
    typeof fallback === "function"
      ? "function"
      : fallback !== null && typeof fallback === "object"
        ? "object"
        : fallback === undefined
          ? "undefined"
          : "primitive";
  const target = isObjectLike(fallback) ? fallback : null;
  let defaultCoversNamed = false;
  if (target && namedExports.length > 0) {
    try {
      defaultCoversNamed = namedExports.every((key) => key in target);
    } catch {
      defaultCoversNamed = false;
    }
  }
  let kind: ModuleKind;
  if (!isObjectLike(loaded)) {
    kind = "empty";
  } else if (!hasDefault) {
    kind = namedExports.length > 0 ? "named-only" : "empty";
  } else if (defaultType === "primitive" || defaultType === "undefined") {
    kind = "default-primitive";
  } else if (namedExports.length > 0 && !defaultCoversNamed) {
    kind = "mixed";
  } else if (defaultType === "function") {
    kind = "default-function";
  } else if (namedExports.length > 0) {
    // default — объект и покрывает именованные экспорты; это CJS-модуль,
    // который Node обернул в ESM-namespace.
    kind = "cjs";
  } else {
    kind = "default-object";
  }
  return {
    kind,
    hasDefault,
    defaultType,
    namedExports,
    defaultCoversNamed,
    callable: typeof fallback === "function" || typeof loaded === "function",
  };
}

/**
 * Развернуть модуль для синтаксиса `use "pkg"`:
 * - auto: default, если он есть и покрывает именованные экспорты (или их нет);
 * - namespace: всегда namespace (для доступа к named);
 * - default: только default (или namespace, если default отсутствует);
 * - named: namespace с именованными экспортами.
 */
export function interopModule(loaded: unknown, mode: InteropMode = "auto"): InteropResult {
  const shape = classifyModule(loaded);
  if (mode === "namespace" || mode === "named") return { value: loaded, shape, strategy: "namespace" };
  if (mode === "default") {
    if (isObjectLike(loaded) && "default" in loaded) {
      return { value: (loaded as Record<string, unknown>).default, shape, strategy: "default" };
    }
    return { value: loaded, shape, strategy: "namespace" };
  }
  if (isObjectLike(loaded) && "default" in loaded) {
    const fallback = (loaded as Record<string, unknown>).default;
    const target = isObjectLike(fallback) ? fallback : null;
    const covered = shape.namedExports.length === 0 || (target !== null && shape.defaultCoversNamed);
    if (target !== null && covered) return { value: fallback, shape, strategy: "default" };
  }
  return { value: loaded, shape, strategy: "namespace" };
}

// ── package.json: exports / subpath / conditions / types ──────────────────

export interface PackageJsonLike {
  name?: string;
  version?: string;
  type?: string;
  main?: string;
  module?: string;
  browser?: string | Record<string, string | false>;
  types?: string;
  typings?: string;
  exports?: unknown;
  imports?: Record<string, unknown>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  engines?: Record<string, string>;
  files?: string[];
  [key: string]: unknown;
}

export interface PackageSpecifier {
  packageName: string;
  subpath: string;
  raw: string;
}

export function parsePackageSpecifier(specifier: string): PackageSpecifier | null {
  const raw = specifier.trim();
  if (!raw || raw.startsWith(".") || raw.startsWith("/") || raw.includes("\\")) return null;
  const parts = raw.split("/");
  if (raw.startsWith("@")) {
    if (parts.length < 2 || !parts[0] || !parts[1]) return null;
    const packageName = `${parts[0]}/${parts[1]}`;
    const rest = parts.slice(2).join("/");
    return { packageName, subpath: rest ? `./${rest}` : ".", raw };
  }
  if (!parts[0]) return null;
  const rest = parts.slice(1).join("/");
  return { packageName: parts[0], subpath: rest ? `./${rest}` : ".", raw };
}

export interface ResolveEntryOptions {
  /** Условия в порядке приоритета; package.json сохраняет свой порядок ключей. */
  conditions?: string[];
  /** Разрешать поле types/typings и условие types. */
  types?: boolean;
}

export interface ResolvedEntry {
  target: string;
  /** Откуда взят путь: exports, module, browser, main, types, index. */
  source: string;
  /** Условие/поле, которое сработало. */
  condition?: string;
  format?: "esm" | "cjs" | "types" | "unknown";
  subpath: string;
}

function targetFormat(target: string, manifest?: PackageJsonLike): ResolvedEntry["format"] {
  const clean = target.split("?")[0]!.toLowerCase();
  if (clean.endsWith(".d.ts") || clean.endsWith(".d.mts") || clean.endsWith(".d.cts")) {
    return "types";
  }
  if (clean.endsWith(".mjs") || clean.endsWith(".mts")) return "esm";
  if (clean.endsWith(".cjs") || clean.endsWith(".cts")) return "cjs";
  if (clean.endsWith(".js") || clean.endsWith(".jsx")) {
    return manifest?.type === "module" ? "esm" : "cjs";
  }
  return "unknown";
}

function isSubpathMap(exportsValue: unknown): exportsValue is Record<string, unknown> {
  if (!exportsValue || typeof exportsValue !== "object" || Array.isArray(exportsValue)) return false;
  return Object.keys(exportsValue as Record<string, unknown>).some((key) => key.startsWith("."));
}

function substituteWildcard(target: string, match: string): string {
  return target.split("*").join(match);
}

interface PickedTarget {
  target: string;
  condition: string;
}

/**
 * Выбрать цель из условного объекта/массива. Ключи объекта перебираются
 * в порядке package.json (как в Node), но только из разрешённых conditions;
 * default разрешён всегда.
 */
function pickConditionalTarget(
  value: unknown,
  conditions: Set<string>,
  wildcard: string | null,
): PickedTarget | null {
  if (typeof value === "string") {
    if (!value.startsWith("./")) return null;
    return { target: wildcard === null ? value : substituteWildcard(value, wildcard), condition: "string" };
  }
  if (Array.isArray(value)) {
    let fallback: PickedTarget | null = null;
    for (const item of value) {
      const picked = pickConditionalTarget(item, conditions, wildcard);
      if (!picked) continue;
      fallback = fallback ?? picked;
      // Массив — запасные варианты; берём первый синтаксически допустимый.
      return picked;
    }
    return fallback;
  }
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (key !== "default" && !conditions.has(key)) continue;
      if (key.startsWith(".")) continue;
      const picked = pickConditionalTarget(nested, conditions, wildcard);
      if (picked) {
        return {
          target: picked.target,
          condition: picked.condition === "string" ? key : `${key}>${picked.condition}`,
        };
      }
    }
  }
  return null;
}

function resolveExports(
  exportsValue: unknown,
  subpath: string,
  conditions: Set<string>,
): PickedTarget | null {
  if (typeof exportsValue === "string" || Array.isArray(exportsValue)) {
    if (subpath !== ".") return null;
    return pickConditionalTarget(exportsValue, conditions, null);
  }
  if (!exportsValue || typeof exportsValue !== "object") return null;
  if (!isSubpathMap(exportsValue)) {
    if (subpath !== ".") return null;
    return pickConditionalTarget(exportsValue, conditions, null);
  }
  const map = exportsValue as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(map, subpath)) {
    const picked = pickConditionalTarget(map[subpath], conditions, null);
    if (picked) return picked;
  }
  // Wildcard-шаблоны: "./*" или "./features/*". Выбираем самый длинный префикс.
  let best: { prefix: string; suffix: string; value: unknown; star: string } | null = null;
  for (const [key, value] of Object.entries(map)) {
    const starIndex = key.indexOf("*");
    if (starIndex === -1) continue;
    const prefix = key.slice(0, starIndex);
    const suffix = key.slice(starIndex + 1);
    if (!subpath.startsWith(prefix) || !subpath.endsWith(suffix)) continue;
    if (subpath.length < prefix.length + suffix.length) continue;
    const star = subpath.slice(prefix.length, subpath.length - suffix.length);
    if (!best || prefix.length > best.prefix.length) best = { prefix, suffix, value, star };
  }
  if (best) return pickConditionalTarget(best.value, conditions, best.star);
  return null;
}

/**
 * Разрешить входную точку пакета по его package.json. Поддерживает:
 * exports (subpath, conditions, wildcard, arrays), module, browser, main,
 * types/typings и fallback index.js.
 */
export function resolvePackageEntry(
  manifest: PackageJsonLike,
  subpath = ".",
  options: ResolveEntryOptions = {},
): ResolvedEntry | null {
  const wantsTypes = options.types === true;
  const conditionList = options.conditions ?? (wantsTypes ? ["types", "node", "import", "default"] : ["node", "import", "default"]);
  const conditions = new Set(conditionList);
  if (wantsTypes) conditions.add("types");

  if (manifest.exports !== undefined) {
    const picked = resolveExports(manifest.exports, subpath, conditions);
    if (picked) {
      return {
        target: picked.target,
        source: "exports",
        condition: picked.condition,
        format: targetFormat(picked.target, manifest),
        subpath,
      };
    }
    // Экспорт объявлен, но данного подпути/условия нет: не подменяем main
    // молча, иначе диагностика станет ложной.
    if (subpath !== ".") return null;
  }

  if (subpath !== ".") {
    if (wantsTypes) {
      const direct = `./${subpath.slice(2)}.d.ts`;
      return { target: direct, source: "subpath-types", format: "types", subpath };
    }
    const direct = subpath;
    return { target: direct, source: "subpath", format: targetFormat(direct, manifest), subpath };
  }

  if (wantsTypes) {
    const typeField = manifest.types ?? manifest.typings;
    if (typeof typeField === "string") {
      return { target: typeField, source: "types", condition: "types", format: "types", subpath };
    }
    const main = typeof manifest.main === "string" ? manifest.main : "./index.js";
    const candidate = main.replace(/\.(m|c)?jsx?$/, ".d.ts");
    return { target: candidate, source: "derived-types", condition: "types", format: "types", subpath };
  }

  if (conditions.has("browser") && typeof manifest.browser === "string") {
    return {
      target: manifest.browser,
      source: "browser",
      condition: "browser",
      format: targetFormat(manifest.browser, manifest),
      subpath,
    };
  }
  if (typeof manifest.module === "string") {
    return {
      target: manifest.module,
      source: "module",
      condition: "module",
      format: "esm",
      subpath,
    };
  }
  if (typeof manifest.main === "string") {
    return {
      target: manifest.main,
      source: "main",
      condition: "main",
      format: targetFormat(manifest.main, manifest),
      subpath,
    };
  }
  if (typeof manifest.browser === "string") {
    return {
      target: manifest.browser,
      source: "browser",
      condition: "browser",
      format: targetFormat(manifest.browser, manifest),
      subpath,
    };
  }
  return {
    target: "./index.js",
    source: "default-index",
    condition: "index",
    format: targetFormat("./index.js", manifest),
    subpath,
  };
}

/** Все цели exports для диагностики (без выбора условий). */
export function listExportTargets(exportsValue: unknown): Array<{ subpath: string; target: string; condition: string }> {
  const out: Array<{ subpath: string; target: string; condition: string }> = [];
  const visit = (value: unknown, subpath: string, path: string[]): void => {
    if (typeof value === "string") {
      if (value.startsWith("./")) out.push({ subpath, target: value, condition: path.join(">") || "string" });
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => visit(item, subpath, [...path, `[${index}]`]));
      return;
    }
    if (value && typeof value === "object") {
      for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
        if (key.startsWith(".")) visit(nested, key, []);
        else visit(nested, subpath, [...path, key]);
      }
    }
  };
  if (isSubpathMap(exportsValue)) {
    for (const [subpath, value] of Object.entries(exportsValue as Record<string, unknown>)) {
      visit(value, subpath, []);
    }
  } else {
    visit(exportsValue, ".", []);
  }
  return out;
}

// ── Версии и зависимости (минимальный semver для честной диагностики) ────

interface ParsedVersion {
  major: number;
  minor: number;
  patch: number;
  prerelease: string;
}

function parseVersion(value: string): ParsedVersion | null {
  const match = value.trim().match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?/);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2] ?? 0),
    patch: Number(match[3] ?? 0),
    prerelease: match[4] ?? "",
  };
}

function compareParsed(a: ParsedVersion, b: ParsedVersion): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (a.prerelease === b.prerelease) return 0;
  if (!a.prerelease) return 1;
  if (!b.prerelease) return -1;
  return a.prerelease.localeCompare(b.prerelease);
}

function comparatorSatisfied(version: ParsedVersion, comparator: string): boolean {
  const text = comparator.trim();
  if (!text || text === "*" || text.toLowerCase() === "x") return true;
  if (text.startsWith("^") || text.startsWith("~")) {
    const base = parseVersion(text.slice(1));
    if (!base) return false;
    if (compareParsed(version, base) < 0) return false;
    if (text.startsWith("~")) {
      return version.major === base.major && version.minor === base.minor;
    }
    if (base.major > 0) return version.major === base.major;
    if (base.minor > 0) return version.major === 0 && version.minor === base.minor;
    return version.major === 0 && version.minor === 0 && version.patch === base.patch;
  }
  const opMatch = text.match(/^(>=|<=|>|<|=)?\s*(.+)$/);
  if (!opMatch) return false;
  const op = opMatch[1] ?? "=";
  const rawTarget = opMatch[2]!.trim();
  if (/^[xX*]$/.test(rawTarget)) return true;
  const target = parseVersion(rawTarget);
  if (!target) return false;
  const cmp = compareParsed(version, target);
  switch (op) {
    case ">=":
      return cmp >= 0;
    case "<=":
      return cmp <= 0;
    case ">":
      return cmp > 0;
    case "<":
      return cmp < 0;
    default:
      return cmp === 0;
  }
}

/** Проверка версии по диапазону npm (^, ~, сравнения, ||, пробелы, x/*). */
export function satisfiesVersionRange(version: string, range: string): boolean {
  const parsed = parseVersion(version);
  if (!parsed) return false;
  const alternatives = range.split("||");
  for (const alternative of alternatives) {
    const text = alternative.trim();
    if (!text || text === "*" || text.toLowerCase() === "latest") return true;
    // Дефисный диапазон: 1.2.3 - 2.3.4
    const hyphen = text.match(/^(\S+)\s+-\s+(\S+)$/);
    const parts = hyphen ? [`>=${hyphen[1]}`, `<=${hyphen[2]}`] : text.split(/\s+/);
    if (parts.every((part) => comparatorSatisfied(parsed, part))) return true;
  }
  return false;
}

export function detectVersionConflict(
  ranges: Array<{ source: string; range: string; resolved?: string }>,
): string[] {
  if (ranges.length < 2) return [];
  const conflicts: string[] = [];
  const resolvedVersions = ranges
    .map((entry) => entry.resolved)
    .filter((entry): entry is string => typeof entry === "string" && parseVersion(entry) !== null);
  if (resolvedVersions.length > 1) {
    const unique = new Set(resolvedVersions.map((entry) => parseVersion(entry)!.major + "." + parseVersion(entry)!.minor + "." + parseVersion(entry)!.patch));
    if (unique.size > 1) {
      conflicts.push(`Resolved versions differ: ${[...unique].join(", ")}`);
    }
  }
  for (const resolved of resolvedVersions) {
    const unsatisfied = ranges.filter((entry) => !satisfiesVersionRange(resolved, entry.range));
    if (unsatisfied.length > 0) {
      conflicts.push(
        `Resolved ${resolved} does not satisfy ${unsatisfied
          .map((entry) => `${entry.source} requires ${entry.range}`)
          .join("; ")}`,
      );
    }
  }
  return conflicts;
}

export interface DependencyReport {
  packageName: string;
  declared?: string;
  installed?: string;
  declaredSatisfied?: boolean;
  requiredBy: Array<{ source: string; range: string; kind: "dependency" | "peer" | "optional" }>;
  peerOptional: boolean;
  optional: boolean;
  issues: string[];
}

/** Свести зависимости из package.json проекта и требований интеграции. */
export function analyzeDependencies(input: {
  packageJson?: PackageJsonLike;
  installed?: Record<string, string | undefined>;
  required?: Record<string, string>;
  peer?: Record<string, string>;
  optional?: Record<string, string>;
}): DependencyReport[] {
  const names = new Set<string>();
  const manifest = input.packageJson ?? {};
  for (const group of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"] as const) {
    for (const name of Object.keys(manifest[group] ?? {})) names.add(name);
  }
  for (const group of [input.required, input.peer, input.optional]) {
    for (const name of Object.keys(group ?? {})) names.add(name);
  }
  const rows: DependencyReport[] = [];
  for (const name of [...names].sort()) {
    const requiredBy: DependencyReport["requiredBy"] = [];
    const declared =
      manifest.dependencies?.[name] ??
      manifest.devDependencies?.[name] ??
      manifest.optionalDependencies?.[name] ??
      manifest.peerDependencies?.[name];
    if (manifest.dependencies?.[name]) {
      requiredBy.push({ source: "project.dependencies", range: manifest.dependencies[name]!, kind: "dependency" });
    }
    if (manifest.devDependencies?.[name]) {
      requiredBy.push({ source: "project.devDependencies", range: manifest.devDependencies[name]!, kind: "dependency" });
    }
    if (manifest.peerDependencies?.[name]) {
      requiredBy.push({ source: "project.peerDependencies", range: manifest.peerDependencies[name]!, kind: "peer" });
    }
    if (manifest.optionalDependencies?.[name]) {
      requiredBy.push({ source: "project.optionalDependencies", range: manifest.optionalDependencies[name]!, kind: "optional" });
    }
    if (input.required?.[name]) {
      requiredBy.push({ source: "integration", range: input.required[name]!, kind: "dependency" });
    }
    if (input.peer?.[name]) {
      requiredBy.push({ source: "integration.peer", range: input.peer[name]!, kind: "peer" });
    }
    if (input.optional?.[name]) {
      requiredBy.push({ source: "integration.optional", range: input.optional[name]!, kind: "optional" });
    }
    const installed = input.installed?.[name];
    const peerOptional = manifest.peerDependenciesMeta?.[name]?.optional === true;
    const issues: string[] = [];
    const declaredSatisfied =
      declared !== undefined && installed !== undefined ? satisfiesVersionRange(installed, declared) : undefined;
    if (installed !== undefined) {
      for (const requirement of requiredBy) {
        if (!satisfiesVersionRange(installed, requirement.range)) {
          issues.push(`${name}@${installed} does not satisfy ${requirement.range} (${requirement.source})`);
        }
      }
    } else if (requiredBy.some((entry) => entry.kind === "dependency")) {
      issues.push(`${name} is not installed`);
    } else if (requiredBy.some((entry) => entry.kind === "peer") && !peerOptional) {
      issues.push(`${name} is a required peer dependency but is not installed`);
    }
    rows.push({
      packageName: name,
      declared,
      installed,
      declaredSatisfied,
      requiredBy,
      peerOptional,
      optional: !!manifest.optionalDependencies?.[name] || !!input.optional?.[name],
      issues,
    });
  }
  return rows;
}

/** Собрать требования ко времени выполнения из engines/package.json. */
export interface RuntimeFeatureSet {
  node: boolean;
  browser: boolean;
  esm: boolean;
  cjs: boolean;
  fetch: boolean;
  webSocket: boolean;
  worker: boolean;
  nodeVersion?: string;
}

export function detectRuntimeFeatures(env: Partial<RuntimeFeatureSet> = {}): RuntimeFeatureSet {
  const nodeVersion =
    env.nodeVersion ??
    (typeof process !== "undefined" && process.versions?.node ? process.versions.node : undefined);
  return {
    node: env.node ?? !!nodeVersion,
    browser: env.browser ?? (typeof window !== "undefined" && typeof document !== "undefined"),
    esm: env.esm ?? true,
    cjs: env.cjs ?? true,
    fetch: env.fetch ?? (typeof fetch === "function"),
    webSocket: env.webSocket ?? (typeof WebSocket !== "undefined"),
    worker: env.worker ?? (typeof Worker !== "undefined"),
    nodeVersion,
  };
}

export const KUZA_RUNTIME_FEATURES = [
  "esm",
  "cjs",
  "async-await",
  "top-level-await",
  "promise",
  "abort-controller",
  "async-iterators",
  "dynamic-import",
  "node-fs",
  "http-server",
  "fetch",
  "dom",
] as const;

export type KuzaRuntimeFeature = (typeof KUZA_RUNTIME_FEATURES)[number];
