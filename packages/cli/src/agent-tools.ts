/**
 * ИНСТРУМЕНТЫ АГЕНТА.
 *
 * Всё, что агент умеет делать с проектом: читать и искать файлы, писать и
 * удалять их, ставить npm-пакеты, скачивать данные по ссылке, запускать
 * проверки и обновлять Kuza.
 *
 * Безопасность: только текущая папка проекта, только разрешённые расширения,
 * никаких секретов, npm-команды — без shell-инъекций, каждая запись и
 * установка спрашивает подтверждение (кроме `--yes`).
 */

import { spawnSync } from "node:child_process";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createInterface } from "node:readline/promises";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { compile, formatDiagnostic, VERSION } from "kuza-core";
import { applyCompileHooks, loadProjectConfig } from "./config.js";
import { cliVersion } from "./kuza-knowledge.js";
import { danger, dim, success, warning } from "./ui.js";

export const SKIP_DIRS = new Set(["node_modules", "dist", ".git", ".next", "build", ".cache", ".vscode"]);
export const WRITABLE = new Set([".kuza", ".md", ".css", ".html", ".json", ".txt", ".js", ".mjs", ".svg"]);
const SECRET = /(^|\/)(\.env(\..*)?|\.npmrc|id_rsa|.*\.pem|.*\.key)$/i;
const TEXT_EXT = new Set([".kuza", ".md", ".css", ".html", ".json", ".txt", ".js", ".mjs", ".ts", ".svg", ".yml", ".yaml"]);

export const MAX_READ = 20000;
export const MAX_LIST = 200;
const MAX_MATCHES = 80;
const MAX_RESULT = 6000;
const MAX_FETCH = 2 * 1024 * 1024;

export type ActionName =
  | "plan"
  | "list"
  | "info"
  | "glob"
  | "grep"
  | "read"
  | "write"
  | "append"
  | "replace"
  | "delete"
  | "mkdir"
  | "check"
  | "run"
  | "install"
  | "fetch"
  | "version"
  | "upgrade"
  | "done";

export interface Action {
  action: ActionName;
  path?: string;
  pattern?: string;
  content?: string;
  find?: string;
  replace?: string;
  all?: boolean;
  offset?: number;
  limit?: number;
  packages?: string[];
  command?: string;
  url?: string;
  summary?: string;
  steps?: string[];
}

export interface ToolContext {
  root: string;
  /** Не спрашивать подтверждение. */
  yes: boolean;
}

/** Проект считается Kuza-проектом, если в нём есть хотя бы один .kuza файл. */
export function findKuzaFiles(root: string, depth = 4): string[] {
  const found: string[] = [];
  const walk = (dir: string, level: number): void => {
    if (level > depth) return;
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      if (found.length >= 80) return;
      if (entry.startsWith(".") && entry !== ".") continue;
      if (SKIP_DIRS.has(entry)) continue;
      const path = join(dir, entry);
      let info;
      try {
        info = statSync(path);
      } catch {
        continue;
      }
      if (info.isDirectory()) walk(path, level + 1);
      else if (entry.endsWith(".kuza")) found.push(path);
    }
  };
  walk(root, 0);
  return found;
}

/** Дерево проекта — контекст агента в первом сообщении. */
export function tree(root: string, depth = 2): string {
  const lines: string[] = [];
  const walk = (dir: string, level: number): void => {
    if (level > depth || lines.length >= MAX_LIST) return;
    let entries: string[];
    try {
      entries = readdirSync(dir).sort();
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.startsWith(".") || SKIP_DIRS.has(entry)) continue;
      const path = join(dir, entry);
      let info;
      try {
        info = statSync(path);
      } catch {
        continue;
      }
      const name = relative(root, path).split(sep).join("/");
      if (info.isDirectory()) {
        lines.push(`${name}/`);
        walk(path, level + 1);
      } else {
        lines.push(`${name} (${info.size} B)`);
      }
      if (lines.length >= MAX_LIST) return;
    }
  };
  walk(root, 0);
  return lines.join("\n");
}

/** Путь внутри проекта и не секрет. */
export function safePath(root: string, target: string): string | null {
  if (!target) return null;
  const path = resolve(root, target);
  if (path !== root && !path.startsWith(root + sep)) return null;
  const rel = relative(root, path).split(sep).join("/");
  if (SECRET.test(rel)) return null;
  if (rel.split("/").some((part) => SKIP_DIRS.has(part))) return null;
  return path;
}

/** Все текстовые файлы проекта (для glob/grep). */
function walkProjectFiles(root: string, visit: (path: string, rel: string) => void): void {
  const walk = (dir: string, level: number): void => {
    if (level > 8) return;
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.startsWith(".") || SKIP_DIRS.has(entry)) continue;
      const path = join(dir, entry);
      let info;
      try {
        info = statSync(path);
      } catch {
        continue;
      }
      const rel = relative(root, path).split(sep).join("/");
      if (info.isDirectory()) walk(path, level + 1);
      else visit(path, rel);
    }
  };
  walk(root, 0);
}

function globToRegExp(pattern: string): RegExp {
  let out = "^";
  const source = pattern.replace(/\\/g, "/").replace(/^\.\//, "");
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]!;
    if (ch === "*") {
      if (source[i + 1] === "*") {
        i++;
        if (source[i + 1] === "/") {
          i++;
          out += "(?:.*/)?";
        } else {
          out += ".*";
        }
      } else {
        out += "[^/]*";
      }
      continue;
    }
    if (ch === "?") {
      out += "[^/]";
      continue;
    }
    out += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(out + "$");
}

function cap(text: string, limit = MAX_RESULT): string {
  return text.length > limit ? text.slice(0, limit) + "\n… [truncated]" : text;
}

/**
 * Не даём ключам и токенам попасть ни в промпт модели, ни в терминал.
 * Вызывается для всех результатов инструментов, включая вывод команд.
 */
export function redact(text: string): string {
  return text
    .replace(/(sk-[A-Za-z0-9_-]{8,})/g, "[REDACTED_KEY]")
    .replace(/(sk-ant-[A-Za-z0-9_-]{8,})/g, "[REDACTED_KEY]")
    .replace(/(Bearer\s+)[A-Za-z0-9._-]{8,}/gi, "$1[REDACTED]")
    .replace(/(x-api-key["':=\s]+)[A-Za-z0-9_-]{8,}/gi, "$1[REDACTED]")
    .replace(
      /\b(KUZA_AI_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY|NPM_TOKEN|GITHUB_TOKEN|DATABASE_URL)\s*[:=]\s*\S+/gi,
      "$1=[REDACTED]",
    );
}

function lineCount(text: string): number {
  return text.split(/\r?\n/).length;
}

function preview(content: string): string {
  const lines = content.split(/\r?\n/);
  return lines.slice(0, 8).join("\n") + (lines.length > 8 ? `\n… (${lines.length} lines)` : "");
}

/** Проверка проекта ровно так же, как в `kuza check`: config hooks + локальные use. */
export async function compileCheck(root: string): Promise<string> {
  const files = findKuzaFiles(root);
  if (files.length === 0) return "No .kuza files found.";
  const cfg = await loadProjectConfig(root);
  const problems: string[] = [];
  for (const path of files) {
    const source = readFileSync(path, "utf8");
    const filename = resolve(path);
    const prepared = applyCompileHooks(cfg, { source, filename });
    const result = compile(prepared, {
      filename,
      resolveModule: (specifier, from = filename) => {
        const target = resolve(dirname(from), specifier);
        return { source: readFileSync(target, "utf8"), filename: target };
      },
    });
    if (!result.ok) {
      problems.push(
        `${relative(root, path).split(sep).join("/")}:\n${formatDiagnostic(result.errors[0]!, source)}`,
      );
    }
  }
  if (problems.length === 0) {
    const warningText = cfg.warnings.length > 0 ? ` Warnings: ${cfg.warnings.join("; ")}` : "";
    return `OK — ${files.length} file(s) compile.${warningText}`;
  }
  return problems.join("\n\n");
}

/** Спросить разрешение у человека. `a` — разрешить всё до конца задачи. */
export async function askConfirm(question: string, ctx: ToolContext): Promise<boolean> {
  if (ctx.yes) return true;
  if (!process.stdin.isTTY) return false;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(`${question} ${dim("[y/N/a=all]")} `)).trim().toLowerCase();
    if (answer === "a" || answer === "all" || answer === "все" || answer === "в") {
      ctx.yes = true;
      return true;
    }
    return answer === "y" || answer === "yes" || answer === "д" || answer === "да";
  } finally {
    rl.close();
  }
}

function npmBinary(): string {
  return process.platform === "win32" ? "npm.cmd" : "npm";
}

/** Без shell:true: команда и аргументы передаются отдельно, инъекция невозможна. */
function runNpm(args: string[], cwd: string, timeout = 180_000) {
  return spawnSync(npmBinary(), args, {
    cwd,
    shell: false,
    encoding: "utf8",
    timeout,
    windowsHide: true,
  });
}

/** Разрешённые команды превращаем в argv — без вызовов оболочки. */
function commandArgv(command: string): string[] | null {
  const text = command.trim();
  if (text === "npm test") return [npmBinary(), "test"];
  const run = text.match(/^npm run ([\w:.-]+)$/);
  if (run) return [npmBinary(), "run", run[1]!];
  const kuza = text.match(/^(?:npx )?kuza (check|build)$/);
  if (kuza) {
    const entry = process.argv[1];
    return entry ? [process.execPath, entry, kuza[1]!] : [npmBinary(), "exec", "--", "kuza", kuza[1]!];
  }
  return null;
}

function runCommand(command: string, cwd: string, timeout = 180_000): string {
  const argv = commandArgv(command);
  if (!argv) return "ERROR: command is not in the allowlist.";
  const result = spawnSync(argv[0]!, argv.slice(1), {
    cwd,
    shell: false,
    encoding: "utf8",
    timeout,
    windowsHide: true,
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  const status = result.status ?? (result.error ? 1 : 0);
  const tail = output.split(/\r?\n/).slice(-40).join("\n");
  return `exit ${status}\n${cap(tail, 4000)}`;
}

function installedVersions(root: string): string {
  const lines: string[] = [`language/core: ${VERSION}`, `CLI: ${cliVersion()}`];
  const path = join(root, "package.json");
  if (existsSync(path)) {
    try {
      const pkg = JSON.parse(readFileSync(path, "utf8")) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      const all = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
      for (const name of ["kuza-lang", "kuza-core"]) {
        if (all[name]) lines.push(`project ${name}: ${all[name]}`);
      }
    } catch {
      lines.push("package.json: cannot parse");
    }
  } else {
    lines.push("package.json: not found");
  }
  return lines.join("\n");
}

function latestNpmVersion(): string {
  const result = runNpm(["view", "kuza-lang", "version"], process.cwd(), 25_000);
  const text = (result.stdout ?? "").trim();
  return result.status === 0 && text ? text : "unknown (no network or npm unavailable)";
}

/** Проверить, что команду запускать безопасно. */
function safeRunCommand(command: string, root: string): string | null {
  const text = command.trim();
  if (!/^npm (run [\w:.-]+|test)$/.test(text) && !/^(npx )?kuza (check|build)$/.test(text)) {
    return `ERROR: only "npm run <script>", "npm test" and "kuza check|build" are allowed (got "${text}").`;
  }
  const scriptMatch = text.match(/^npm run ([\w:.-]+)$/);
  if (scriptMatch) {
    const path = join(root, "package.json");
    if (!existsSync(path)) return "ERROR: no package.json in this project.";
    try {
      const pkg = JSON.parse(readFileSync(path, "utf8")) as { scripts?: Record<string, string> };
      if (!pkg.scripts?.[scriptMatch[1]!]) return `ERROR: package.json has no script "${scriptMatch[1]}".`;
    } catch {
      return "ERROR: cannot parse package.json.";
    }
  }
  return null;
}

function normalizedFetchHost(url: URL): string {
  return url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
}

function fetchAllowlist(): string[] {
  return (process.env.KUZA_AI_FETCH_HOSTS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

/** Защита от обращения к локальным именам через fetch (SSRF). */
function fetchHostAllowed(url: URL): boolean {
  const host = normalizedFetchHost(url);
  const allow = fetchAllowlist();
  if (allow.length > 0) {
    return allow.some((entry) => host === entry || host.endsWith(`.${entry}`));
  }
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "::1"
  ) {
    return false;
  }
  return true;
}

function expandIPv6(input: string): number[] | null {
  const text = input.split("%")[0]!.toLowerCase();
  if (text.includes(".")) {
    const lastColon = text.lastIndexOf(":");
    if (lastColon === -1) return null;
    const ipv4 = text.slice(lastColon + 1);
    if (isIP(ipv4) !== 4) return null;
    const octets = ipv4.split(".").map(Number);
    const high = ((octets[0]! << 8) | octets[1]!).toString(16);
    const low = ((octets[2]! << 8) | octets[3]!).toString(16);
    return expandIPv6(`${text.slice(0, lastColon + 1)}${high}:${low}`);
  }
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (halves.length === 2 ? missing < 0 : missing !== 0) return null;
  const raw =
    halves.length === 2 ? [...left, ...Array<string>(missing).fill("0"), ...right] : left;
  if (raw.length !== 8 || raw.some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;
  return raw.map((part) => parseInt(part, 16));
}

/** true для loopback/private/link-local/reserved адресов — их нельзя fetch-ить агенту. */
export function isBlockedFetchAddress(address: string): boolean {
  const value = address.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0]!;
  const family = isIP(value);
  if (family === 4) {
    const [a, b, c] = value.split(".").map(Number) as [number, number, number, number];
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a === 198 && b === 51 && c === 100) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    if (a >= 224) return true;
    return false;
  }
  if (family === 6) {
    if (value.startsWith("::ffff:")) {
      const mapped = value.slice(7);
      if (isIP(mapped) === 4) return isBlockedFetchAddress(mapped);
    }
    const groups = expandIPv6(value);
    if (!groups) return true;
    const [g0, g1, g2, g3, g4, g5, g6, g7] = groups as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    if (groups.every((group) => group === 0)) return true;
    if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0 && g6 === 0 && g7 === 1) {
      return true;
    }
    if ((g0 & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
    if ((g0 & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((g0 & 0xff00) === 0xff00) return true; // multicast
    if (g0 === 0x2002 || (g0 === 0x2001 && g1 === 0)) return true; // 6to4, Teredo
    if (
      g0 === 0 &&
      g1 === 0 &&
      g2 === 0 &&
      g3 === 0 &&
      g4 === 0 &&
      (g5 === 0xffff || g5 === 0)
    ) {
      const mapped = [
        (g6 >> 8) & 255,
        g6 & 255,
        (g7 >> 8) & 255,
        g7 & 255,
      ].join(".");
      return isBlockedFetchAddress(mapped);
    }
    return false;
  }
  return false;
}

/** Проверить URL перед каждым сетевым запросом, включая каждый redirect. */
async function validateFetchUrl(url: URL): Promise<string | null> {
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return "only http(s) URLs are allowed.";
  }
  if (!fetchHostAllowed(url)) {
    return "this host is not allowed. Set KUZA_AI_FETCH_HOSTS to a comma-separated allowlist if you trust it.";
  }
  const host = normalizedFetchHost(url);
  // Явный allowlist — доверие оператора к перечисленным хостам.
  if (fetchAllowlist().length > 0) return null;
  if (isBlockedFetchAddress(host)) return "this address is blocked.";
  try {
    const addresses = await lookup(host, { all: true, verbatim: true });
    if (addresses.length === 0) return `cannot resolve host "${host}".`;
    const blocked = addresses.find((entry) => isBlockedFetchAddress(entry.address));
    if (blocked) return `host "${host}" resolves to a blocked address (${blocked.address}).`;
  } catch {
    return `cannot resolve host "${host}".`;
  }
  return null;
}

const MAX_FETCH_REDIRECTS = 5;

async function discardResponse(response: Response): Promise<void> {
  try {
    await response.body?.cancel();
  } catch {
    /* тело уже закрыто или недоступно */
  }
}

async function readTextCapped(response: Response, limit: number): Promise<string | null> {
  const length = response.headers.get("content-length");
  if (length && Number(length) > limit) {
    await discardResponse(response);
    return null;
  }
  if (!response.body) {
    const text = await response.text();
    return text.length > limit ? null : text;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      total += chunk.value.byteLength;
      if (total > limit) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
    return text;
  } finally {
    try {
      reader.releaseLock();
    } catch {
      /* уже освобождён */
    }
  }
}

const PACKAGE_NAME = /^(@[\w.-]+\/)?[\w.-]+(@[\w.^~*<>=|-]+)?$/;

/** Выполнить одно действие агента и вернуть текст результата для модели. */
async function executeActionInner(action: Action, ctx: ToolContext): Promise<string> {
  const { root } = ctx;

  switch (action.action) {
    case "plan": {
      const steps = (action.steps ?? []).filter(Boolean);
      if (steps.length === 0) return "ERROR: plan needs steps: [\"…\"].";
      console.log(dim("Plan:"));
      steps.forEach((step, index) => console.log(dim(`  ${index + 1}. ${step}`)));
      return "Plan recorded. Now execute it step by step.";
    }

    case "list": {
      const path = safePath(root, action.path ?? ".");
      if (!path) return "ERROR: path is outside the project.";
      console.log(dim(`› list ${action.path ?? "."}`));
      try {
        return readdirSync(path).slice(0, MAX_LIST).join("\n") || "(empty)";
      } catch {
        return "ERROR: cannot read that folder.";
      }
    }

    case "info": {
      const path = safePath(root, action.path ?? "");
      if (!path || !existsSync(path)) return "ERROR: file not found or path not allowed.";
      try {
        const info = statSync(path);
        const lines = lineCount(info.isFile() ? readFileSync(path, "utf8") : "");
        return [
          `path: ${action.path}`,
          `type: ${info.isDirectory() ? "directory" : "file"}`,
          `size: ${info.size} bytes`,
          `lines: ${lines}`,
          `modified: ${info.mtime.toISOString()}`,
        ].join("\n");
      } catch {
        return "ERROR: cannot inspect that path.";
      }
    }

    case "glob": {
      const pattern = action.pattern ?? action.path ?? "**/*.kuza";
      console.log(dim(`› glob ${pattern}`));
      let regex: RegExp;
      try {
        regex = globToRegExp(pattern);
      } catch {
        return "ERROR: bad glob pattern.";
      }
      const matches: string[] = [];
      walkProjectFiles(root, (_path, rel) => {
        if (matches.length < 100 && regex.test(rel)) matches.push(rel);
      });
      return matches.length ? matches.join("\n") : `No files match ${pattern}.`;
    }

    case "grep": {
      const pattern = action.pattern ?? "";
      if (!pattern) return "ERROR: grep needs a pattern.";
      console.log(dim(`› grep ${pattern}`));
      let regex: RegExp;
      try {
        regex = new RegExp(pattern, "i");
      } catch {
        return "ERROR: bad regular expression.";
      }
      const hits: string[] = [];
      walkProjectFiles(root, (path, rel) => {
        if (hits.length >= MAX_MATCHES) return;
        if (!TEXT_EXT.has(extname(rel))) return;
        let text: string;
        try {
          if (statSync(path).size > 400_000) return;
          text = readFileSync(path, "utf8");
        } catch {
          return;
        }
        const lines = text.split(/\r?\n/);
        for (let i = 0; i < lines.length && hits.length < MAX_MATCHES; i++) {
          if (regex.test(lines[i]!)) hits.push(`${rel}:${i + 1}: ${lines[i]!.trim().slice(0, 200)}`);
        }
      });
      return hits.length ? hits.join("\n") : `No matches for ${pattern}.`;
    }

    case "read": {
      const path = safePath(root, action.path ?? "");
      if (!path || !existsSync(path)) return "ERROR: file not found or path not allowed.";
      console.log(dim(`› read ${action.path}`));
      const text = readFileSync(path, "utf8");
      const lines = text.split(/\r?\n/);
      const offset = Math.max(0, (action.offset ?? 1) - 1);
      const limit = action.limit && action.limit > 0 ? action.limit : undefined;
      const slice = lines.slice(offset, limit ? offset + limit : undefined);
      let out = slice.join("\n");
      if (out.length > MAX_READ) out = out.slice(0, MAX_READ) + "\n… [truncated]";
      if (offset > 0 || (limit && offset + limit < lines.length)) {
        out = `[lines ${offset + 1}–${offset + slice.length} of ${lines.length}]\n${out}`;
      }
      return out || "(empty file)";
    }

    case "write": {
      const path = safePath(root, action.path ?? "");
      const content = action.content ?? "";
      if (!path) return "ERROR: path is outside the project.";
      if (!WRITABLE.has(extname(path))) return `ERROR: ${extname(path) || "this file type"} is read-only for the agent.`;
      const exists = existsSync(path);
      console.log(`${exists ? warning("~") : success("+")} ${action.path} ${dim(`(${lineCount(content)} lines)`)}`);
      console.log(dim(preview(content).replace(/^/gm, "    ")));
      if (!(await askConfirm(`Write ${action.path}?`, ctx))) {
        return "REJECTED: the user did not approve this write. Ask before changing files or finish.";
      }
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content, "utf8");
      return `Wrote ${action.path} (${content.length} bytes). Reminder: run check.`;
    }

    case "append": {
      const path = safePath(root, action.path ?? "");
      const content = action.content ?? "";
      if (!path) return "ERROR: path is outside the project.";
      if (!WRITABLE.has(extname(path))) return `ERROR: ${extname(path) || "this file type"} is read-only.`;
      console.log(warning(`+ ${action.path}`) + dim(` (append ${lineCount(content)} lines)`));
      if (!(await askConfirm(`Append to ${action.path}?`, ctx))) return "REJECTED: the user did not approve.";
      mkdirSync(dirname(path), { recursive: true });
      const current = existsSync(path) ? readFileSync(path, "utf8") : "";
      writeFileSync(path, current + content, "utf8");
      return `Appended to ${action.path}. Reminder: run check.`;
    }

    case "replace": {
      const path = safePath(root, action.path ?? "");
      const find = action.find ?? "";
      const replacement = action.replace ?? "";
      if (!path || !existsSync(path)) return "ERROR: file not found or path not allowed.";
      if (!find) return "ERROR: empty find fragment.";
      const current = readFileSync(path, "utf8");
      if (!current.includes(find)) {
        return `ERROR: fragment not found in ${action.path}. Read the file and copy the exact text.`;
      }
      console.log(warning(`~ ${action.path}`) + dim(` (replace ${lineCount(find)} line(s))`));
      if (!(await askConfirm(`Apply this change to ${action.path}?`, ctx))) {
        return "REJECTED: the user did not approve this change.";
      }
      const next = action.all ? current.split(find).join(replacement) : current.replace(find, replacement);
      writeFileSync(path, next, "utf8");
      return `Patched ${action.path}. Reminder: run check.`;
    }

    case "delete": {
      const path = safePath(root, action.path ?? "");
      if (!path || !existsSync(path)) return "ERROR: file not found or path not allowed.";
      if (!WRITABLE.has(extname(path))) return `ERROR: ${extname(path) || "this file type"} cannot be deleted by the agent.`;
      if (!(await askConfirm(`Delete ${action.path}?`, ctx))) return "REJECTED: the user did not approve the deletion.";
      rmSync(path, { force: true });
      console.log(danger(`- ${action.path}`));
      return `Deleted ${action.path}.`;
    }

    case "mkdir": {
      const path = safePath(root, action.path ?? "");
      if (!path) return "ERROR: path is outside the project.";
      console.log(warning(`+ ${action.path}/`));
      if (!(await askConfirm(`Create folder ${action.path}?`, ctx))) {
        return "REJECTED: the user did not approve creating the folder.";
      }
      mkdirSync(path, { recursive: true });
      return `Created folder ${action.path}.`;
    }

    case "check": {
      const result = await compileCheck(root);
      console.log(dim("› check ") + (result.startsWith("OK") ? success(result) : danger(result.split("\n")[0]!)));
      return result;
    }

    case "run": {
      const command = action.command ?? "";
      const problem = safeRunCommand(command, root);
      if (problem) return problem;
      console.log(dim(`› run ${command}`));
      if (!(await askConfirm(`Run "${command}"?`, ctx))) return "REJECTED: the user did not approve running it.";
      return runCommand(command, root);
    }

    case "install": {
      const packages = (action.packages ?? []).map((name) => name.trim()).filter(Boolean);
      if (packages.length === 0) return "ERROR: install needs packages: [\"lodash\"].";
      const bad = packages.find((name) => !PACKAGE_NAME.test(name));
      if (bad) return `ERROR: "${bad}" is not a valid package name.`;
      console.log(dim(`› install ${packages.join(" ")}`));
      if (!(await askConfirm(`Install ${packages.join(", ")}?`, ctx))) return "REJECTED: the user did not approve the install.";
      const result = runNpm(["install", ...packages, "--no-audit", "--no-fund"], root);
      const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim().split(/\r?\n/).slice(-20).join("\n");
      const status = result.status ?? 1;
      if (status === 0) {
        return `Installed ${packages.join(", ")}. Use it with: use "${packages[0]!.replace(/@.*$/, "")}";\n${cap(output, 2000)}`;
      }
      return `ERROR: npm install failed (exit ${status}).\n${cap(output, 2000)}`;
    }

    case "fetch": {
      const raw = action.url ?? "";
      let current: URL;
      try {
        current = new URL(raw);
      } catch {
        return "ERROR: invalid URL.";
      }
      console.log(dim(`› fetch ${raw}`));
      let response: Response | undefined;
      for (let hop = 0; hop <= MAX_FETCH_REDIRECTS; hop++) {
        const problem = await validateFetchUrl(current);
        if (problem) return `ERROR: ${problem}`;
        try {
          response = await fetch(current, {
            signal: AbortSignal.timeout(20_000),
            redirect: "manual",
          });
        } catch (error) {
          return `ERROR: request failed: ${error instanceof Error ? error.message : String(error)}`;
        }
        if (![301, 302, 303, 307, 308].includes(response.status)) break;
        if (hop === MAX_FETCH_REDIRECTS) return "ERROR: too many redirects.";
        const location = response.headers.get("location");
        if (!location) return `ERROR: HTTP ${response.status} for ${current.href}`;
        let next: URL;
        try {
          next = new URL(location, current);
        } catch {
          return "ERROR: invalid redirect URL.";
        }
        await discardResponse(response);
        current = next;
        response = undefined;
      }
      if (!response) return "ERROR: request failed.";
      if (!response.ok) {
        await discardResponse(response);
        return `ERROR: HTTP ${response.status} for ${current.href}`;
      }
      const text = await readTextCapped(response, MAX_FETCH);
      if (text === null) return "ERROR: response is too large (>2 MB).";
      if (!action.path) return cap(text, 12000);
      const path = safePath(root, action.path);
      if (!path) return "ERROR: path is outside the project.";
      if (!WRITABLE.has(extname(path))) return `ERROR: ${extname(path) || "this file type"} is read-only.`;
      if (!(await askConfirm(`Save ${current.host} to ${action.path}?`, ctx))) return "REJECTED: the user did not approve saving it.";
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text, "utf8");
      return `Saved ${current.href} → ${action.path} (${text.length} bytes).`;
    }

    case "version": {
      const latest = latestNpmVersion();
      const result = `${installedVersions(root)}\nlatest on npm: kuza-lang ${latest}`;
      console.log(dim("› version"));
      console.log(dim(result.replace(/^/gm, "  ")));
      return result;
    }

    case "upgrade": {
      console.log(dim("› upgrade kuza-lang@latest"));
      if (!(await askConfirm("Install kuza-lang@latest in this project?", ctx))) {
        return "REJECTED: the user did not approve the upgrade.";
      }
      const result = runNpm(
        ["install", "kuza-lang@latest", "--save", "--no-audit", "--no-fund"],
        root,
        240_000,
      );
      const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim().split(/\r?\n/).slice(-20).join("\n");
      const status = result.status ?? 1;
      if (status !== 0) return `ERROR: upgrade failed (exit ${status}).\n${cap(output, 2000)}`;
      const installed = installedVersions(root);
      return `Upgraded. ${installed}\nThe user must restart the dev server. Re-run check before claiming done.\n${cap(output, 1200)}`;
    }

    case "done":
      return "Use done only through the agent loop.";

    default:
      return `ERROR: unknown action "${String((action as Action).action)}".`;
  }
}

/** Все результаты проходят через фильтр секретов. */
export async function executeAction(action: Action, ctx: ToolContext): Promise<string> {
  return redact(await executeActionInner(action, ctx));
}

/** Короткая подпись действия для журнала. */
export function describeAction(action: Action): string {
  switch (action.action) {
    case "read":
    case "list":
    case "glob":
    case "grep":
      return "";
    case "run":
      return `run ${action.command ?? ""}`;
    case "install":
      return `install ${(action.packages ?? []).join(" ")}`;
    case "fetch":
      return `fetch ${action.url ?? ""}`;
    default:
      return action.action;
  }
}

