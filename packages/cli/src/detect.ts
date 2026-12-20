/**
 * Определение проекта до установки Kuza.
 *
 * Интересует не «папка пустая или нет», а реальные признаки проекта:
 * манифесты, зависимости, скрипты, конфигурация, исходники и workspace-структура.
 * README, LICENSE и .git сами по себе проектом не считаются.
 */

import { existsSync, readFileSync, readdirSync, type Dirent } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

export type ProjectKind = "empty" | "existing" | "kuza" | "monorepo";

export interface PackageJsonInfo {
  name?: string;
  private?: boolean;
  type?: string;
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  peerDependencies: Record<string, string>;
  optionalDependencies: Record<string, string>;
  workspaces: string[];
  packageManager?: string;
  raw: Record<string, unknown>;
}

export interface ProjectDetection {
  dir: string;
  kind: ProjectKind;
  /** Настоящий проект Kuza: есть .kuza-файлы, kuza.config.js или .kuza/. */
  existingKuza: boolean;
  hasProjectMarkers: boolean;
  markers: string[];
  kuzaMarkers: string[];
  frameworks: string[];
  languages: string[];
  packageJson?: PackageJsonInfo;
  dependencies: string[];
  workspaceRoot?: string;
  workspacePatterns: string[];
  isWorkspaceRoot: boolean;
  isWorkspacePackage: boolean;
  workspaceName?: string;
  packageManager?: string;
  notes: string[];
  ignoredFiles: string[];
}

const KUZA_PACKAGES = new Set(["kuza-lang", "kuza-core"]);
const LOCK_FILES: Array<[string, string]> = [
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["bun.lockb", "bun"],
  ["bun.lock", "bun"],
  ["package-lock.json", "npm"],
];

const IGNORED_NAMES = new Set([
  ".git",
  ".hg",
  ".svn",
  ".vscode",
  ".idea",
  ".DS_Store",
  "Thumbs.db",
  "node_modules",
  "docs",
]);

const FRAMEWORK_BY_DEPENDENCY: Record<string, string> = {
  react: "react",
  "react-dom": "react",
  next: "nextjs",
  vue: "vue",
  nuxt: "nuxt",
  "@angular/core": "angular",
  svelte: "svelte",
  "@sveltejs/kit": "sveltekit",
  "solid-js": "solid",
  astro: "astro",
  preact: "preact",
  "react-native": "react-native",
  expo: "expo",
  "@capacitor/core": "capacitor",
  electron: "electron",
  express: "express",
  fastify: "fastify",
  "@nestjs/core": "nestjs",
  koa: "koa",
  hono: "hono",
  prisma: "prisma",
  "@prisma/client": "prisma",
  "drizzle-orm": "drizzle",
  mongoose: "mongoose",
  typeorm: "typeorm",
  redis: "redis",
  ioredis: "redis",
  "socket.io": "socket.io",
  "socket.io-client": "socket.io",
  tailwindcss: "tailwindcss",
  vite: "vite",
  webpack: "webpack",
  typescript: "typescript",
};

const FILE_FRAMEWORK_PATTERNS: Array<[RegExp, string]> = [
  [/^next\.config\./, "nextjs"],
  [/^nuxt\.config\./, "nuxt"],
  [/^svelte\.config\./, "svelte"],
  [/^astro\.config\./, "astro"],
  [/^vite\.config\./, "vite"],
  [/^webpack\.config\./, "webpack"],
  [/^angular\.json$/, "angular"],
  [/^tailwind\.config\./, "tailwindcss"],
  [/^capacitor\.config\./, "capacitor"],
];

const MARKER_FILE_PATTERNS: RegExp[] = [
  /^tsconfig(\..+)?\.json$/,
  /^jsconfig\.json$/,
  /^vite\.config\./,
  /^webpack\.config\./,
  /^next\.config\./,
  /^nuxt\.config\./,
  /^angular\.json$/,
  /^svelte\.config\./,
  /^astro\.config\./,
  /^remix\.config\./,
  /^gatsby-config\./,
  /^tailwind\.config\./,
  /^postcss\.config\./,
  /^babel\.config\./,
  /^jest\.config\./,
  /^vitest\.config\./,
  /^cypress\.config\./,
  /^playwright\.config\./,
  /^deno\.json$/,
  /^bunfig\.toml$/,
  /^package-lock\.json$/,
  /^yarn\.lock$/,
  /^pnpm-lock\.yaml$/,
  /^bun\.lockb?$/,
  /^index\.html$/,
  /^pyproject\.toml$/,
  /^requirements\.txt$/,
  /^setup\.py$/,
  /^setup\.cfg$/,
  /^Pipfile$/,
  /^manage\.py$/,
  /^.*\.(csproj|fsproj|vbproj|sln)$/,
  /^global\.json$/,
  /^Directory\.Build\.(props|targets)$/,
  /^pom\.xml$/,
  /^build\.gradle(\.kts)?$/,
  /^settings\.gradle(\.kts)?$/,
  /^Cargo\.toml$/,
  /^go\.mod$/,
  /^composer\.json$/,
  /^Gemfile$/,
  /^Package\.swift$/,
  /^pubspec\.yaml$/,
  /^app\.json$/,
  /^capacitor\.config\./,
];

const MARKER_DIRS = new Set([
  "src",
  "app",
  "pages",
  "components",
  "public",
  "server",
  "client",
  "api",
  "lib",
  "android",
  "ios",
  "prisma",
  "migrations",
  "packages",
  "apps",
  "libs",
  "tests",
  "test",
  "__tests__",
]);

const SOURCE_EXTENSIONS = new Set([
  ".py",
  ".cs",
  ".fs",
  ".vb",
  ".java",
  ".kt",
  ".kts",
  ".rs",
  ".go",
  ".php",
  ".rb",
  ".swift",
  ".dart",
  ".c",
  ".cc",
  ".cpp",
  ".h",
  ".hpp",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".vue",
  ".svelte",
  ".astro",
  ".html",
]);

function emptyPackage(): PackageJsonInfo {
  return {
    scripts: {},
    dependencies: {},
    devDependencies: {},
    peerDependencies: {},
    optionalDependencies: {},
    workspaces: [],
    raw: {},
  };
}

function stringRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, string> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (typeof item === "string") result[key] = item;
  }
  return result;
}

function readPackageJson(dir: string, notes: string[]): PackageJsonInfo | undefined {
  const path = join(dir, "package.json");
  if (!existsSync(path)) return undefined;
  try {
    const raw = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
    const workspacesValue = raw.workspaces;
    let workspaces: string[] = [];
    if (Array.isArray(workspacesValue)) {
      workspaces = workspacesValue.filter((entry): entry is string => typeof entry === "string");
    } else if (
      workspacesValue &&
      typeof workspacesValue === "object" &&
      Array.isArray((workspacesValue as { packages?: unknown }).packages)
    ) {
      workspaces = ((workspacesValue as { packages: unknown[] }).packages).filter(
        (entry): entry is string => typeof entry === "string",
      );
    }
    const info: PackageJsonInfo = {
      name: typeof raw.name === "string" ? raw.name : undefined,
      private: raw.private === true,
      type: typeof raw.type === "string" ? raw.type : undefined,
      scripts: stringRecord(raw.scripts),
      dependencies: stringRecord(raw.dependencies),
      devDependencies: stringRecord(raw.devDependencies),
      peerDependencies: stringRecord(raw.peerDependencies),
      optionalDependencies: stringRecord(raw.optionalDependencies),
      workspaces,
      packageManager: typeof raw.packageManager === "string" ? raw.packageManager : undefined,
      raw,
    };
    return info;
  } catch {
    notes.push("package.json is not valid JSON — it will be preserved untouched");
    return undefined;
  }
}

function isDefaultNpmScript(name: string, value: string): boolean {
  if (name !== "test") return false;
  return /no test specified/i.test(value);
}

/** package.json считается признаком проекта, а не только «{ dependencies: { kuza-lang } }». */
function isMeaningfulPackage(dir: string, info: PackageJsonInfo): boolean {
  const deps = [
    ...Object.keys(info.dependencies),
    ...Object.keys(info.devDependencies),
    ...Object.keys(info.peerDependencies),
    ...Object.keys(info.optionalDependencies),
  ].filter((name) => !KUZA_PACKAGES.has(name));
  if (deps.length > 0) return true;
  if (info.workspaces.length > 0) return true;
  if (info.packageManager) return true;
  if (
    Object.entries(info.scripts).some(
      ([name, value]) => value.trim().length > 0 && !isDefaultNpmScript(name, value),
    )
  ) {
    return true;
  }
  for (const field of ["main", "module", "exports", "bin"] as const) {
    const value = info.raw[field];
    if (value === undefined) continue;
    if (field === "main" && value === "index.js" && !existsSync(join(dir, "index.js"))) continue;
    if (typeof value === "string" && value.trim().length > 0) return true;
    if (value && typeof value === "object" && Object.keys(value as object).length > 0) return true;
  }
  return false;
}

function workspacePatterns(dir: string, info: PackageJsonInfo | undefined): string[] {
  const patterns: string[] = [];
  if (info) patterns.push(...info.workspaces);
  for (const yamlName of ["pnpm-workspace.yaml", "pnpm-workspace.yml"]) {
    const path = join(dir, yamlName);
    if (!existsSync(path)) continue;
    try {
      const text = readFileSync(path, "utf8");
      let inPackages = false;
      for (const line of text.split(/\r?\n/)) {
        if (/^\s*packages\s*:/.test(line)) {
          inPackages = true;
          continue;
        }
        if (inPackages) {
          if (/^\S/.test(line) && line.trim().length > 0) {
            inPackages = false;
            continue;
          }
          const match = /^\s*-\s*['"]?([^'"#]+?)['"]?\s*(?:#.*)?$/.exec(line);
          if (match) patterns.push(match[1]!.trim());
        }
      }
    } catch {
      /* некорректный yaml не должен ломать определение */
    }
  }
  const lernaPath = join(dir, "lerna.json");
  if (existsSync(lernaPath)) {
    try {
      const lerna = JSON.parse(readFileSync(lernaPath, "utf8")) as { packages?: unknown };
      if (Array.isArray(lerna.packages)) {
        for (const item of lerna.packages) if (typeof item === "string") patterns.push(item);
      }
    } catch {
      /* игнорируем */
    }
  }
  return [...new Set(patterns)];
}

function isWorkspaceRoot(dir: string, info: PackageJsonInfo | undefined, patterns: string[]): boolean {
  if (patterns.length > 0) return true;
  if (existsSync(join(dir, "pnpm-workspace.yaml")) || existsSync(join(dir, "pnpm-workspace.yml"))) {
    return true;
  }
  if (existsSync(join(dir, "lerna.json")) || existsSync(join(dir, "rush.json"))) return true;
  if (existsSync(join(dir, "nx.json"))) {
    return existsSync(join(dir, "packages")) || existsSync(join(dir, "apps")) || Boolean(info?.workspaces.length);
  }
  return false;
}

function findWorkspaceRoot(
  dir: string,
  notes: string[],
): { root?: string; patterns: string[]; rootPackage?: PackageJsonInfo } {
  let current = resolve(dir);
  for (;;) {
    const info = readPackageJson(current, notes);
    const patterns = workspacePatterns(current, info);
    if (isWorkspaceRoot(current, info, patterns)) {
      return { root: current, patterns, rootPackage: info };
    }
    const parent = dirname(current);
    if (parent === current) return { patterns: [] };
    current = parent;
  }
}

function globToRegExp(pattern: string): RegExp {
  const normalized = pattern.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
  let source = "";
  for (let index = 0; index < normalized.length; index++) {
    const char = normalized[index]!;
    if (char === "*") {
      if (normalized[index + 1] === "*") {
        source += ".*";
        index++;
      } else {
        source += "[^/]*";
      }
    } else if (char === "?") {
      source += "[^/]";
    } else if ("\\^$+?.()|{}[]".includes(char)) {
      source += "\\" + char;
    } else {
      source += char;
    }
  }
  return new RegExp("^" + source + "$");
}

function matchesWorkspacePatterns(rel: string, patterns: string[]): boolean {
  let matched = false;
  for (const pattern of patterns) {
    const negative = pattern.startsWith("!");
    const body = negative ? pattern.slice(1) : pattern;
    if (globToRegExp(body).test(rel)) {
      if (negative) return false;
      matched = true;
    }
  }
  return matched;
}

function extensionOf(name: string): string {
  const index = name.lastIndexOf(".");
  return index > 0 ? name.slice(index).toLowerCase() : "";
}

function findKuzaMarkers(dir: string): string[] {
  const found: string[] = [];
  const skipDirs = new Set([
    "node_modules",
    "dist",
    "build",
    ".git",
    ".next",
    ".nuxt",
    ".output",
    "coverage",
    ".cache",
    ".vscode",
    "public",
  ]);

  const walk = (folder: string, depth: number): void => {
    if (depth > 4 || found.length >= 30) return;
    let entries: Dirent[];
    try {
      entries = readdirSync(folder, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (found.length >= 30) return;
      const name = String(entry.name);
      const path = join(folder, name);
      if (entry.isFile()) {
        if (name.endsWith(".kuza")) {
          found.push(relative(dir, path).split(sep).join("/"));
        }
        continue;
      }
      if (!entry.isDirectory()) continue;
      if (skipDirs.has(name)) continue;
      // Не заходим в соседние пакеты workspace: их .kuza-файлы не делают корень Kuza-проектом.
      if (depth > 0 && existsSync(join(path, "package.json"))) continue;
      if (depth === 0 && ["packages", "apps", "libs"].includes(name) && existsSync(join(path, "package.json"))) {
        continue;
      }
      walk(path, depth + 1);
    }
  };

  walk(dir, 0);
  found.sort();
  return found;
}

function detectFrameworks(dependencies: string[], markers: string[]): string[] {
  const found = new Set<string>();
  for (const dependency of dependencies) {
    const framework = FRAMEWORK_BY_DEPENDENCY[dependency];
    if (framework) found.add(framework);
  }
  for (const marker of markers) {
    for (const [pattern, framework] of FILE_FRAMEWORK_PATTERNS) {
      if (pattern.test(marker)) found.add(framework);
    }
    if (/^android\/?$/.test(marker) || /^ios\/?$/.test(marker)) found.add("mobile-native");
    if (marker === "pubspec.yaml") found.add("flutter");
  }
  return [...found].sort();
}

function detectLanguages(
  markers: string[],
  dependencies: string[],
  packageInfo: PackageJsonInfo | undefined,
): string[] {
  const found = new Set<string>();
  const has = (name: string) => markers.some((marker) => marker === name || marker.startsWith(name));
  if (
    has("tsconfig.json") ||
    markers.some((marker) => /\.(ts|tsx)$/.test(marker)) ||
    dependencies.includes("typescript")
  ) {
    found.add("typescript");
  }
  if (
    packageInfo ||
    markers.some((marker) => /\.(js|jsx|mjs|cjs)$/.test(marker) || marker === "src") ||
    markers.some((marker) => /\.(vue|svelte|astro)$/.test(marker))
  ) {
    found.add("javascript");
  }
  for (const marker of markers) {
    if (/\.py$/.test(marker) || ["requirements.txt", "pyproject.toml", "setup.py", "Pipfile", "manage.py"].includes(marker)) {
      found.add("python");
    }
    if (/\.(csproj|fsproj|vbproj|sln|cs|fs|vb)$/.test(marker)) found.add("csharp");
    if (/\.(java|kt|kts)$/.test(marker) || ["pom.xml", "build.gradle", "build.gradle.kts"].includes(marker)) {
      found.add("jvm");
    }
    if (marker === "Cargo.toml" || /\.rs$/.test(marker)) found.add("rust");
    if (marker === "go.mod" || /\.go$/.test(marker)) found.add("go");
    if (marker === "composer.json" || /\.php$/.test(marker)) found.add("php");
    if (marker === "Gemfile" || /\.rb$/.test(marker)) found.add("ruby");
    if (marker === "Package.swift" || /\.swift$/.test(marker)) found.add("swift");
    if (marker === "pubspec.yaml" || /\.dart$/.test(marker)) found.add("dart");
  }
  return [...found].sort();
}

function detectPackageManager(
  dir: string,
  info: PackageJsonInfo | undefined,
): string | undefined {
  if (info?.packageManager) return info.packageManager.split("@")[0];
  for (const [file, manager] of LOCK_FILES) {
    if (existsSync(join(dir, file))) return manager;
  }
  return info ? "npm" : undefined;
}

/** Полное, но не разрушительное сканирование каталога. */
export function detectProject(target: string): ProjectDetection {
  const dir = resolve(target);
  const notes: string[] = [];
  const markers: string[] = [];
  const ignoredFiles: string[] = [];
  const packageInfo = readPackageJson(dir, notes);
  const markerSet = new Set<string>();

  let entries: Dirent[] = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    // Каталога ещё нет — это чистый проект.
  }

  for (const entry of entries) {
    const name = String(entry.name);
    if (IGNORED_NAMES.has(name)) continue;
    if (name.startsWith(".")) {
      ignoredFiles.push(name);
      continue;
    }
    if (/^(readme|license|licence|changelog|contributing|code_of_conduct)(\.|$)/i.test(name)) {
      ignoredFiles.push(name);
      continue;
    }
    if (entry.isDirectory()) {
      if (MARKER_DIRS.has(name)) markerSet.add(name + "/");
      continue;
    }
    if (!entry.isFile()) continue;
    if (name === "package.json") continue;
    if (name.endsWith(".kuza")) continue;
    if (MARKER_FILE_PATTERNS.some((pattern) => pattern.test(name))) {
      markerSet.add(name);
      continue;
    }
    if (SOURCE_EXTENSIONS.has(extensionOf(name))) {
      markerSet.add(name);
    }
  }

  if (packageInfo) {
    if (isMeaningfulPackage(dir, packageInfo)) {
      markerSet.add("package.json");
    } else {
      ignoredFiles.push("package.json (only Kuza dependencies / empty manifest)");
      notes.push("package.json contains no other dependencies, scripts or workspace config");
    }
    if (packageInfo.workspaces.length > 0) {
      // workspace config уже отмечен выше как package.json, но сохраняем отдельный маркер
      markerSet.add("workspaces");
    }
  }

  markers.push(...[...markerSet].sort());
  ignoredFiles.sort();

  const kuzaFiles = findKuzaMarkers(dir);
  const kuzaMarkers = [...kuzaFiles];
  if (existsSync(join(dir, "kuza.config.js"))) kuzaMarkers.push("kuza.config.js");
  if (existsSync(join(dir, ".kuza"))) kuzaMarkers.push(".kuza/");
  kuzaMarkers.sort();
  const existingKuza = kuzaMarkers.length > 0;

  const allDependencies = packageInfo
    ? [
        ...Object.keys(packageInfo.dependencies),
        ...Object.keys(packageInfo.devDependencies),
        ...Object.keys(packageInfo.peerDependencies),
        ...Object.keys(packageInfo.optionalDependencies),
      ]
    : [];
  const dependencies = [...new Set(allDependencies)].sort();
  const nonKuzaDependencies = dependencies.filter((name) => !KUZA_PACKAGES.has(name));
  if (
    packageInfo &&
    !existingKuza &&
    dependencies.some((name) => KUZA_PACKAGES.has(name))
  ) {
    notes.push("Kuza package is present in package.json but no .kuza files or config exist yet");
  }

  const workspace = findWorkspaceRoot(dir, notes);
  const workspaceRoot = workspace.root ? resolve(workspace.root) : undefined;
  const isWorkspaceRoot = Boolean(workspaceRoot && resolve(dir) === workspaceRoot);
  let isWorkspacePackage = false;
  if (workspaceRoot && !isWorkspaceRoot) {
    const rel = relative(workspaceRoot, resolve(dir)).split(sep).join("/");
    if (rel && !rel.startsWith("..")) {
      isWorkspacePackage =
        matchesWorkspacePatterns(rel, workspace.patterns) || existsSync(join(dir, "package.json"));
    }
  }

  const finalMarkers = [...markerSet].sort();
  const hasProjectMarkers = finalMarkers.length > 0;
  const kind: ProjectKind = existingKuza
    ? "kuza"
    : isWorkspaceRoot
      ? "monorepo"
      : hasProjectMarkers
        ? "existing"
        : "empty";

  if (kind === "empty" && ignoredFiles.length > 0) {
    notes.push(
      `ignored metadata only: ${ignoredFiles.join(", ")} — not treated as an established project`,
    );
  }

  const frameworks = detectFrameworks(nonKuzaDependencies, finalMarkers);
  const languages = detectLanguages(finalMarkers, nonKuzaDependencies, packageInfo);
  const packageManager = detectPackageManager(dir, packageInfo);
  const workspaceName = packageInfo?.name;

  return {
    dir,
    kind,
    existingKuza,
    hasProjectMarkers,
    markers: finalMarkers,
    kuzaMarkers,
    frameworks,
    languages,
    packageJson: packageInfo,
    dependencies,
    workspaceRoot,
    workspacePatterns: workspace.patterns,
    isWorkspaceRoot,
    isWorkspacePackage,
    workspaceName,
    packageManager,
    notes: [...new Set(notes)],
    ignoredFiles,
  };
}

export function describeDetection(detection: ProjectDetection): string {
  if (detection.kind === "kuza") {
    return `existing Kuza project (${detection.kuzaMarkers.slice(0, 3).join(", ")})`;
  }
  if (detection.kind === "monorepo") {
    return `monorepo/workspace root (${detection.workspacePatterns.join(", ") || "workspace config"})`;
  }
  if (detection.kind === "existing") {
    const stack = [...new Set([...detection.frameworks, ...detection.languages])];
    const suffix = stack.length > 0 ? ` [${stack.join(", ")}]` : "";
    const sample = detection.markers.slice(0, 5).join(", ");
    return `existing project${suffix} (${sample})`;
  }
  return "empty/new project";
}
