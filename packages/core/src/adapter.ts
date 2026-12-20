import {
  ADAPTER_API_VERSION,
  KUZA_RUNTIME_FEATURES,
  detectRuntimeFeatures,
  satisfiesVersionRange,
  type InteropMode,
  type KuzaRuntimeFeature,
} from "./interop.js";
import { VERSION as KUZA_VERSION } from "./config.js";

/**
 * Честный словарь совместимости (не заменяет статусы каталога CLI
 * verified/candidate/planned, а уточняет, как именно достигнута поддержка):
 *
 *  - native            пакет работает через обычный ESM/CommonJS import без адаптера;
 *  - verified          совместимость подтверждена автоматическим тестом с реальным пакетом;
 *  - official-adapter  поставляется официальный адаптер Kuza с кодовой обвязкой/сборкой;
 *  - partial           поддержана только часть сценариев, ограничения перечислены;
 *  - experimental      работы ведутся, стабильность API не гарантируется;
 *  - planned           только план/каталог, интеграции ещё нет.
 */
export type CompatibilityLevel =
  | "native"
  | "verified"
  | "official-adapter"
  | "partial"
  | "experimental"
  | "planned";

export const COMPATIBILITY_LEVELS: CompatibilityLevel[] = [
  "native",
  "verified",
  "official-adapter",
  "partial",
  "experimental",
  "planned",
];

export interface AdapterPackage {
  name: string;
  /** Диапазон версий, с которым работает адаптер. */
  range?: string;
  /** Точная версия, на которой адаптер реально проверен. */
  testedWith?: string;
  optional?: boolean;
}

export interface AdapterCompatibility {
  level: CompatibilityLevel;
  /** Диапазон версий Kuza (например ^0.5.0). */
  kuza: string;
  node?: string;
  browser?: boolean;
  runtimeFeatures?: KuzaRuntimeFeature[];
  /** Что именно проверено или почему уровень partial/experimental. */
  notes?: string[];
}

export interface AdapterRuntimeConfig {
  /** Как разворачивать модуль в `use`: auto (по умолчанию), default, namespace, named. */
  importMode?: InteropMode;
  /** Команда установки/настройки, которую может показать CLI. */
  setup?: string;
  /** Имена хостовых глобальных функций/объектов, которые использует адаптер. */
  globals?: string[];
}

export interface AdapterBuildConfig {
  bundler?: "kuza" | "esbuild" | "vite" | "custom";
  external?: string[];
  entry?: string;
  options?: Record<string, unknown>;
}

export interface AdapterTypesConfig {
  source: "bundled" | "@types" | "none";
  package?: string;
}

export interface AdapterFile {
  path: string;
  content: string;
}

export interface AdapterContext {
  projectDir: string;
  kuzaVersion: string;
  nodeVersion?: string;
  runtime: ReturnType<typeof detectRuntimeFeatures>;
}

export interface KuzaAdapter {
  apiVersion: number;
  id: string;
  name: string;
  version: string;
  description?: string;
  package: AdapterPackage;
  compatibility: AdapterCompatibility;
  runtime?: AdapterRuntimeConfig;
  build?: AdapterBuildConfig;
  types?: AdapterTypesConfig;
  files?: AdapterFile[] | ((context: AdapterContext) => AdapterFile[]);
  docs?: string;
  hooks?: {
    setup?: (context: AdapterContext) => void | Promise<void>;
  };
}

export interface AdapterIssue {
  path: string;
  message: string;
  severity: "error" | "warning";
}

export interface AdapterValidationResult {
  valid: boolean;
  errors: AdapterIssue[];
  warnings: AdapterIssue[];
  adapter?: KuzaAdapter;
}

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const VERSION_RANGE_PATTERN = /^[\^~<>=*\d.xX\s|.-]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateFileList(files: unknown, issues: AdapterIssue[], path: string): void {
  if (files === undefined) return;
  if (typeof files === "function") return;
  if (!Array.isArray(files)) {
    issues.push({ path, message: "files должен быть массивом или функцией от контекста", severity: "error" });
    return;
  }
  files.forEach((file, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isRecord(file) || typeof file.path !== "string" || typeof file.content !== "string") {
      issues.push({ path: itemPath, message: "файл адаптера должен содержать строковые path и content", severity: "error" });
      return;
    }
    if (
      file.path.startsWith("/") ||
      file.path.startsWith("\\") ||
      /^[A-Za-z]:/.test(file.path) ||
      file.path.split(/[\\/]/).includes("..")
    ) {
      issues.push({
        path: `${itemPath}.path`,
        message: "путь файла адаптера должен быть относительным и не выходить за пределы проекта",
        severity: "error",
      });
    }
  });
}

/** Проверить декларацию адаптера без запуска его кода. */
export function validateAdapter(value: unknown): AdapterValidationResult {
  const errors: AdapterIssue[] = [];
  const warnings: AdapterIssue[] = [];
  if (!isRecord(value)) {
    errors.push({ path: "$", message: "адаптер должен быть объектом", severity: "error" });
    return { valid: false, errors, warnings };
  }
  if (value.apiVersion !== ADAPTER_API_VERSION) {
    errors.push({
      path: "apiVersion",
      message: `ожидается apiVersion=${ADAPTER_API_VERSION}, получено ${String(value.apiVersion)}`,
      severity: "error",
    });
  }
  if (typeof value.id !== "string" || !ID_PATTERN.test(value.id)) {
    errors.push({
      path: "id",
      message: "id должен состоять из строчных латинских букв, цифр и дефиса",
      severity: "error",
    });
  }
  if (typeof value.name !== "string" || value.name.trim() === "") {
    errors.push({ path: "name", message: "name обязателен", severity: "error" });
  }
  if (typeof value.version !== "string" || !SEMVER_PATTERN.test(value.version)) {
    errors.push({ path: "version", message: "version должен быть semver вида 1.2.3", severity: "error" });
  }
  if (!isRecord(value.package) || typeof value.package.name !== "string" || value.package.name.trim() === "") {
    errors.push({ path: "package.name", message: "package.name обязателен", severity: "error" });
  } else {
    const pkg = value.package;
    if (pkg.range !== undefined && (typeof pkg.range !== "string" || !VERSION_RANGE_PATTERN.test(pkg.range))) {
      errors.push({ path: "package.range", message: "package.range должен быть диапазоном версий npm", severity: "error" });
    }
    if (pkg.testedWith !== undefined && (typeof pkg.testedWith !== "string" || !SEMVER_PATTERN.test(pkg.testedWith))) {
      errors.push({ path: "package.testedWith", message: "package.testedWith должен быть semver", severity: "error" });
    }
    if (
      typeof pkg.range === "string" &&
      typeof pkg.testedWith === "string" &&
      !satisfiesVersionRange(pkg.testedWith, pkg.range)
    ) {
      warnings.push({
        path: "package.testedWith",
        message: `testedWith ${pkg.testedWith} не входит в диапазон ${pkg.range}`,
        severity: "warning",
      });
    }
  }
  if (!isRecord(value.compatibility)) {
    errors.push({ path: "compatibility", message: "compatibility обязателен", severity: "error" });
  } else {
    const compat = value.compatibility;
    if (typeof compat.level !== "string" || !COMPATIBILITY_LEVELS.includes(compat.level as CompatibilityLevel)) {
      errors.push({
        path: "compatibility.level",
        message: `level должен быть одним из: ${COMPATIBILITY_LEVELS.join(", ")}`,
        severity: "error",
      });
    }
    if (typeof compat.kuza !== "string" || !VERSION_RANGE_PATTERN.test(compat.kuza)) {
      errors.push({ path: "compatibility.kuza", message: "compatibility.kuza должен быть диапазоном версий", severity: "error" });
    }
    if (compat.node !== undefined && (typeof compat.node !== "string" || !VERSION_RANGE_PATTERN.test(compat.node))) {
      errors.push({ path: "compatibility.node", message: "compatibility.node должен быть диапазоном версий", severity: "error" });
    }
    if (compat.browser !== undefined && typeof compat.browser !== "boolean") {
      errors.push({ path: "compatibility.browser", message: "compatibility.browser должен быть boolean", severity: "error" });
    }
    if (compat.notes !== undefined && (!Array.isArray(compat.notes) || compat.notes.some((note) => typeof note !== "string"))) {
      errors.push({ path: "compatibility.notes", message: "compatibility.notes должен быть массивом строк", severity: "error" });
    }
    if (compat.runtimeFeatures !== undefined) {
      if (!Array.isArray(compat.runtimeFeatures)) {
        errors.push({
          path: "compatibility.runtimeFeatures",
          message: "runtimeFeatures должен быть массивом",
          severity: "error",
        });
      } else {
        for (const feature of compat.runtimeFeatures) {
          if (!KUZA_RUNTIME_FEATURES.includes(feature as KuzaRuntimeFeature)) {
            errors.push({
              path: "compatibility.runtimeFeatures",
              message: `неизвестная возможность рантайма: ${String(feature)}`,
              severity: "error",
            });
          }
        }
      }
    }
  }
  if (value.runtime !== undefined) {
    if (!isRecord(value.runtime)) {
      errors.push({ path: "runtime", message: "runtime должен быть объектом", severity: "error" });
    } else {
      const mode = value.runtime.importMode;
      if (mode !== undefined && !["auto", "default", "namespace", "named"].includes(String(mode))) {
        errors.push({
          path: "runtime.importMode",
          message: "importMode должен быть auto, default, namespace или named",
          severity: "error",
        });
      }
      if (value.runtime.globals !== undefined && !Array.isArray(value.runtime.globals)) {
        errors.push({ path: "runtime.globals", message: "globals должен быть массивом имён", severity: "error" });
      } else if (Array.isArray(value.runtime.globals) && value.runtime.globals.some((name) => typeof name !== "string")) {
        errors.push({ path: "runtime.globals", message: "globals должен содержать только строки", severity: "error" });
      }
      if (value.runtime.setup !== undefined && typeof value.runtime.setup !== "string") {
        errors.push({ path: "runtime.setup", message: "runtime.setup должен быть строкой-командой", severity: "error" });
      }
    }
  }
  if (value.build !== undefined) {
    if (!isRecord(value.build)) {
      errors.push({ path: "build", message: "build должен быть объектом", severity: "error" });
    } else if (
      value.build.bundler !== undefined &&
      !["kuza", "esbuild", "vite", "custom"].includes(String(value.build.bundler))
    ) {
      errors.push({
        path: "build.bundler",
        message: "bundler должен быть kuza, esbuild, vite или custom",
        severity: "error",
      });
    }
  }
  if (value.types !== undefined) {
    if (!isRecord(value.types) || !["bundled", "@types", "none"].includes(String(value.types.source))) {
      errors.push({
        path: "types.source",
        message: "types.source должен быть bundled, @types или none",
        severity: "error",
      });
    }
  }
  if (value.hooks !== undefined && (!isRecord(value.hooks) || (value.hooks.setup !== undefined && typeof value.hooks.setup !== "function"))) {
    errors.push({ path: "hooks.setup", message: "hooks.setup должен быть функцией", severity: "error" });
  } else if (isRecord(value.hooks)) {
    for (const key of Object.keys(value.hooks)) {
      if (key !== "setup") {
        warnings.push({ path: `hooks.${key}`, message: `неизвестный хук "${key}" будет проигнорирован`, severity: "warning" });
      }
    }
  }
  validateFileList(value.files, errors, "files");
  if (value.docs !== undefined && typeof value.docs !== "string") {
    errors.push({ path: "docs", message: "docs должен быть строкой", severity: "error" });
  }
  if (value.description !== undefined && typeof value.description !== "string") {
    errors.push({ path: "description", message: "description должен быть строкой", severity: "error" });
  }
  if (isRecord(value.package) && value.package.optional !== undefined && typeof value.package.optional !== "boolean") {
    errors.push({ path: "package.optional", message: "package.optional должен быть boolean", severity: "error" });
  }
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    ...(errors.length === 0 ? { adapter: value as unknown as KuzaAdapter } : {}),
  };
}

/** Создать адаптер с проверкой контракта (удобно для сторонних авторов). */
export function defineAdapter(adapter: KuzaAdapter): KuzaAdapter {
  const result = validateAdapter(adapter);
  if (!result.valid) {
    const details = result.errors.map((issue) => `${issue.path}: ${issue.message}`).join("; ");
    throw new Error(`Invalid Kuza adapter: ${details}`);
  }
  return adapter;
}

export interface AdapterCompatibilityReport {
  compatible: boolean;
  issues: AdapterIssue[];
  runtime: ReturnType<typeof detectRuntimeFeatures>;
  kuzaVersion: string;
}

function currentKuzaVersion(): string {
  return KUZA_VERSION;
}

function currentNodeVersion(): string | undefined {
  if (typeof process !== "undefined" && process.versions?.node) return process.versions.node;
  return undefined;
}

/** Проверить адаптер против текущей версии Kuza, Node и возможностей рантайма. */
export function checkAdapterCompatibility(
  adapter: KuzaAdapter,
  env: { kuzaVersion?: string; nodeVersion?: string; runtime?: Partial<ReturnType<typeof detectRuntimeFeatures>> } = {},
): AdapterCompatibilityReport {
  const runtime = detectRuntimeFeatures({
    ...(env.nodeVersion ? { nodeVersion: env.nodeVersion } : {}),
    ...(env.runtime ?? {}),
  });
  const kuzaVersion = env.kuzaVersion ?? currentKuzaVersion();
  const nodeVersion = env.nodeVersion ?? currentNodeVersion();
  const issues: AdapterIssue[] = [];
  if (!satisfiesVersionRange(kuzaVersion, adapter.compatibility.kuza)) {
    issues.push({
      path: "compatibility.kuza",
      message: `адаптер требует Kuza ${adapter.compatibility.kuza}, установлена ${kuzaVersion}`,
      severity: "error",
    });
  }
  if (adapter.compatibility.node) {
    if (!nodeVersion) {
      issues.push({
        path: "compatibility.node",
        message: `адаптер требует Node.js ${adapter.compatibility.node}, но рантайм не Node.js`,
        severity: "error",
      });
    } else if (!satisfiesVersionRange(nodeVersion, adapter.compatibility.node)) {
      issues.push({
        path: "compatibility.node",
        message: `адаптер требует Node.js ${adapter.compatibility.node}, установлена ${nodeVersion}`,
        severity: "error",
      });
    }
  }
  if (adapter.compatibility.browser === true && !runtime.browser) {
    // Браузерное окружение проверяется во время выполнения в браузере, поэтому
    // в Node это предупреждение, а не ошибка.
    issues.push({
      path: "compatibility.browser",
      message: "адаптер предназначен для браузера; сейчас выполнено вне браузера",
      severity: "warning",
    });
  }
  for (const feature of adapter.compatibility.runtimeFeatures ?? []) {
    const available =
      feature === "node-fs" || feature === "http-server"
        ? runtime.node
        : feature === "fetch"
          ? runtime.fetch
          : feature === "dom"
            ? runtime.browser
            : true;
    if (!available) {
      issues.push({
        path: "compatibility.runtimeFeatures",
        message: `возможность рантайма "${feature}" недоступна в текущем окружении`,
        severity: "error",
      });
    }
  }
  return {
    compatible: issues.every((issue) => issue.severity !== "error"),
    issues,
    runtime,
    kuzaVersion,
  };
}

/** Создать контекст для файлов/хуков адаптера. */
export function createAdapterContext(projectDir: string, env: { kuzaVersion?: string; nodeVersion?: string } = {}): AdapterContext {
  return {
    projectDir,
    kuzaVersion: env.kuzaVersion ?? currentKuzaVersion(),
    nodeVersion: env.nodeVersion ?? currentNodeVersion(),
    runtime: detectRuntimeFeatures(env.nodeVersion ? { nodeVersion: env.nodeVersion } : {}),
  };
}
