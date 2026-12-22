/**
 * TypeScript-совместимость Kuza:
 *  - генерация `.d.ts` для `.kuza`-функций/views;
 *  - разбор `.d.ts` (интерфейсы, type-алиасы, generics, unions/intersections,
 *    declare module, re-exports) для честной диагностики типов;
 *  - выбор файла типов из package.json (exports.types / types / производный .d.ts).
 *
 * Это не полноценный type checker: Kuza не проверяет типы во время выполнения,
 * а сгенерированные объявления намеренно используют `any` там, где вывод
 * невозможен. Зато результат — валидный TypeScript, который можно положить
 * рядом с `kuza build --lib`.
 */

import type * as AST from "./ast.js";
import { parse } from "./parser.js";
import { KuzaError } from "./errors.js";
import {
  resolvePackageEntry,
  parsePackageSpecifier,
  type PackageJsonLike,
  type ResolvedEntry,
} from "./interop.js";

export interface KuzaDeclaration {
  name: string;
  kind: "function" | "view";
  params: Array<{ name: string; type: string; optional: boolean }>;
  returns: string;
  async: boolean;
}

export interface DeclarationResult {
  ok: boolean;
  code: string;
  declarations: KuzaDeclaration[];
  /** Что не удалось вывести: честные причины для any, а не молчание. */
  diagnostics?: DtsDiagnostic[];
  error?: { message: string; line?: number; column?: number };
}

function quoteKey(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
}

function unwrapPromise(type: string): string {
  const trimmed = type.trim();
  if (trimmed.startsWith("Promise<") && trimmed.endsWith(">")) {
    return trimmed.slice("Promise<".length, -1) || "unknown";
  }
  return trimmed;
}

function unionTypes(types: string[]): string {
  const unique = [...new Set(types.map((type) => type.trim()).filter(Boolean))];
  if (unique.length === 0) return "void";
  if (unique.length === 1) return unique[0]!;
  return unique.join(" | ");
}

/** Тип элемента массива: T[] / Array<T> / ReadonlyArray<T>. */
function elementType(type: string): string | null {
  const trimmed = type.trim();
  if (trimmed.endsWith("[]")) return trimmed.slice(0, -2) || "unknown";
  for (const prefix of ["Array<", "ReadonlyArray<"]) {
    if (trimmed.startsWith(prefix) && trimmed.endsWith(">")) return trimmed.slice(prefix.length, -1);
  }
  return null;
}

/** Тип поля из структурного типа `{ a: string; b: number }` (плоско). */
function objectFieldType(type: string, key: string): string | null {
  const trimmed = type.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) return null;
  const body = trimmed.slice(1, -1);
  for (const part of body.split(";")) {
    const index = part.indexOf(":");
    if (index < 0) continue;
    const field = part.slice(0, index).trim().replace(/\?$/, "").replace(/^["']|["']$/g, "");
    if (field === key) return part.slice(index + 1).trim() || "unknown";
  }
  return null;
}

/** Тип результата функции `(a: T) => R` → R. */
function callableReturnType(type: string): string | null {
  const trimmed = type.trim();
  const arrow = trimmed.lastIndexOf("=>");
  if (arrow < 0) return null;
  if (!trimmed.startsWith("(") && !trimmed.includes("=>")) return null;
  return trimmed.slice(arrow + 2).trim() || "unknown";
}

/**
 * Типы команд, которые можно вывести без type checker.
 * Намеренно консервативно: неизвестная команда остаётся any.
 */
const COMMAND_TYPES: Record<string, string> = {
  str: "string",
  int: "number",
  float: "number",
  len: "number",
  count: "number",
  floor: "number",
  ceil: "number",
  round: "number",
  abs: "number",
  sum: "number",
  avg: "number",
  join: "string",
  trim: "string",
  upper: "string",
  lower: "string",
  replace: "string",
  padleft: "string",
  padright: "string",
  substring: "string",
  split: "string[]",
  keys: "string[]",
  values: "unknown[]",
  entries: "unknown[]",
  now: "string",
  today: "string",
  uuid: "string",
  id: "string",
  bool: "boolean",
  typeof: "string",
};

const METHOD_TYPES: Record<string, (receiver: string) => string> = {
  touppercase: () => "string",
  tolowercase: () => "string",
  trim: () => "string",
  tostring: () => "string",
  join: () => "string",
  push: () => "number",
  unshift: () => "number",
  pop: (receiver) => elementType(receiver) ?? "any",
  shift: (receiver) => elementType(receiver) ?? "any",
  filter: (receiver) => receiver,
  slice: (receiver) => receiver,
  reverse: (receiver) => receiver,
  sort: (receiver) => receiver,
};

interface InferContext {
  vars: Map<string, string>;
  functions: Map<string, KuzaDeclaration>;
}

function inferExpression(node: AST.Expression, context: InferContext): string {
  switch (node.kind) {
    case "NumberLit":
      return "number";
    case "StringLit":
    case "TemplateLit":
    case "InterpolatedString":
      return "string";
    case "BoolLit":
      return "boolean";
    case "NullLit":
      return "null";
    case "ArrayLit": {
      if (node.elements.length === 0) return "unknown[]";
      return `${unionTypes(node.elements.map((item) => inferExpression(item, context)))}[]`;
    }
    case "ObjectLit": {
      const fields = node.properties.map(
        (prop) => `${quoteKey(prop.key)}: ${inferExpression(prop.value, context)}`,
      );
      return fields.length > 0 ? `{ ${fields.join("; ")} }` : "Record<string, unknown>";
    }
    case "TableLiteral":
      return "Array<Record<string, unknown>>";
    case "Identifier":
      return context.vars.get(node.name) ?? "any";
    case "AwaitExpr":
      return unwrapPromise(inferExpression(node.argument, context));
    case "CallExpr": {
      const declaration = context.functions.get(node.callee);
      if (declaration) {
        return declaration.async ? `Promise<${declaration.returns}>` : declaration.returns;
      }
      const variable = context.vars.get(node.callee);
      if (variable) {
        const result = callableReturnType(variable);
        if (result) return result;
      }
      return "any";
    }
    case "LambdaExpr": {
      const params = node.params.map((param) => `${param}: any`).join(", ");
      const vars = new Map(context.vars);
      for (const param of node.params) vars.set(param, "any");
      const result = inferExpression(node.body, { ...context, vars });
      return `(${params}) => ${result}`;
    }
    case "UnaryExpr":
      return node.operator === "not" ? "boolean" : "number";
    case "BinaryExpr": {
      if (["<", ">", "<=", ">=", "==", "!=", "&&", "||"].includes(node.operator)) return "boolean";
      if (node.operator === "+") {
        const left = inferExpression(node.left, context);
        const right = inferExpression(node.right, context);
        if (left === "string" || right === "string") return "string";
        if (left === "number" && right === "number") return "number";
        return "any";
      }
      if (["-", "*", "/", "%", "**"].includes(node.operator)) return "number";
      return "any";
    }
    case "IndexExpr": {
      const base = inferExpression(node.object, context);
      if (base === "string") return "string";
      const element = elementType(base);
      if (element) return element;
      return "any";
    }
    case "SliceExpr":
      return inferExpression(node.object, context);
    case "RangeExpr":
      return "number[]";
    case "MemberExpr": {
      const object = inferExpression(node.object, context);
      if (node.property === "length" && (object === "string" || elementType(object))) return "number";
      const field = objectFieldType(object, node.property);
      if (field) return field;
      return "any";
    }
    case "MethodCallExpr": {
      const receiver = inferExpression(node.object, context);
      const method = METHOD_TYPES[node.method.toLowerCase()];
      if (method) return method(receiver);
      if (node.method === "map" && elementType(receiver)) {
        const callback = node.args[0];
        if (callback && callback.kind === "LambdaExpr") {
          return `${inferExpression(callback.body, context)}[]`;
        }
        return "unknown[]";
      }
      return "any";
    }
    case "CommandExpr": {
      if (node.body) return "any";
      return COMMAND_TYPES[node.commandId.toLowerCase()] ?? "any";
    }
    case "SelectQuery":
      return "Array<Record<string, unknown>>";
    default:
      return "any";
  }
}

function inferStatements(body: AST.Statement[], context: InferContext): string {
  const vars = new Map(context.vars);
  const localContext: InferContext = { ...context, vars };
  const returns: string[] = [];
  for (const statement of body) {
    if (statement.kind === "VarDecl") {
      vars.set(statement.name, inferExpression(statement.value, localContext));
    } else if (statement.kind === "ReturnStmt") {
      returns.push(statement.value ? inferExpression(statement.value, localContext) : "void");
    } else if (statement.kind === "IfStmt") {
      returns.push(inferStatements(statement.then, localContext));
      if (Array.isArray(statement.otherwise)) returns.push(inferStatements(statement.otherwise, localContext));
      else if (statement.otherwise && statement.otherwise.kind === "IfStmt") {
        returns.push(inferStatements([statement.otherwise], localContext));
      }
    } else if (
      statement.kind === "WhileStmt" ||
      statement.kind === "ForStmt" ||
      statement.kind === "ForEachStmt" ||
      statement.kind === "ForRangeStmt"
    ) {
      returns.push(inferStatements(statement.body, localContext));
    } else if (statement.kind === "TryStmt") {
      returns.push(inferStatements(statement.body, localContext));
      if (statement.catchBody) returns.push(inferStatements(statement.catchBody, localContext));
    }
  }
  const meaningful = returns.filter((type) => type !== "void");
  return meaningful.length > 0 ? unionTypes(meaningful) : "void";
}

const ASYNC_COMMANDS = new Set([
  "wait",
  "sleep",
  "all",
  "allsettled",
  "race",
  "any",
  "timeout",
  "retry",
  "mapasync",
  "filterasync",
  "foreachasync",
  "collectasync",
]);

/** Нужно ли сделать функцию async (await/wait/async-foreach/внешний use/вызов async-функции). */
function usesAsync(body: AST.Statement[], functions: Map<string, KuzaDeclaration>): boolean {
  const visitExpression = (node: AST.Expression | null | undefined): boolean => {
    if (!node) return false;
    switch (node.kind) {
      case "AwaitExpr":
        return true;
      case "CommandExpr":
        return ASYNC_COMMANDS.has(node.commandId.toLowerCase()) || (node.body ? visitStatements(node.body) : false);
      case "CallExpr":
        if (functions.get(node.callee)?.async) return true;
        return node.args.some(visitExpression);
      case "LambdaExpr":
        return false; // вложенная функция сама отвечает за свой async
      case "BinaryExpr":
        return visitExpression(node.left) || visitExpression(node.right);
      case "UnaryExpr":
        return visitExpression(node.argument);
      case "ArrayLit":
        return node.elements.some(visitExpression);
      case "ObjectLit":
        return node.properties.some((prop) => visitExpression(prop.value));
      case "InterpolatedString":
        return node.parts.some((part) => (typeof part === "string" ? false : visitExpression(part)));
      case "TemplateLit":
        return false;
      case "IndexExpr":
        return visitExpression(node.object) || visitExpression(node.index);
      case "SliceExpr":
        return visitExpression(node.object) || visitExpression(node.from) || visitExpression(node.to);
      case "MemberExpr":
        return visitExpression(node.object);
      case "MethodCallExpr":
        return visitExpression(node.object) || node.args.some(visitExpression);
      case "RangeExpr":
        return visitExpression(node.from) || visitExpression(node.to);
      case "SelectQuery":
      case "TableLiteral":
        return false;
      default:
        return false;
    }
  };
  const visitStatements = (statements: AST.Statement[]): boolean => {
    for (const statement of statements) {
      switch (statement.kind) {
        case "UseStmt":
          if (statement.external) return true;
          if (statement.body && visitStatements(statement.body)) return true;
          break;
        case "VarDecl":
          if (visitExpression(statement.value)) return true;
          break;
        case "Assign":
          if (visitExpression(statement.value)) return true;
          break;
        case "ExprStmt":
          if (visitExpression(statement.expression)) return true;
          break;
        case "ReturnStmt":
          if (visitExpression(statement.value)) return true;
          break;
        case "ThrowStmt":
          if (visitExpression(statement.value)) return true;
          break;
        case "IfStmt":
          if (visitExpression(statement.condition)) return true;
          if (visitStatements(statement.then)) return true;
          if (Array.isArray(statement.otherwise) && visitStatements(statement.otherwise)) return true;
          if (statement.otherwise && !Array.isArray(statement.otherwise) && statement.otherwise.kind === "IfStmt") {
            if (visitStatements([statement.otherwise])) return true;
          }
          break;
        case "WhileStmt":
          if (visitExpression(statement.condition) || visitStatements(statement.body)) return true;
          break;
        case "ForStmt":
          if (statement.init && visitStatements([statement.init])) return true;
          if (visitExpression(statement.condition)) return true;
          if (statement.step && visitStatements([statement.step])) return true;
          if (visitStatements(statement.body)) return true;
          break;
        case "ForEachStmt":
          if (statement.await) return true;
          if (visitExpression(statement.iterable) || visitStatements(statement.body)) return true;
          break;
        case "ForRangeStmt":
          if (visitExpression(statement.from) || visitExpression(statement.to) || visitStatements(statement.body)) {
            return true;
          }
          break;
        case "TryStmt":
          if (visitStatements(statement.body)) return true;
          if (statement.catchBody && visitStatements(statement.catchBody)) return true;
          break;
        case "TableInsertStmt":
          if (statement.values.some(visitExpression)) return true;
          break;
        case "TableUpdateStmt":
          if (
            statement.changes.some((change) => visitExpression(change.value)) ||
            visitExpression(statement.where)
          ) {
            return true;
          }
          break;
        case "TableDeleteStmt":
          if (visitExpression(statement.where)) return true;
          break;
        case "FuncDecl":
          break; // вложенные функции не делают внешнюю async
        default:
          break;
      }
    }
    return false;
  };
  return visitStatements(body);
}

/** Сгенерировать `.d.ts` для исходника Kuza. */
export function generateDeclarations(source: string, options: { filename?: string } = {}): DeclarationResult {
  let program: AST.Program;
  try {
    program = parse(source, { filename: options.filename });
  } catch (error) {
    if (error instanceof KuzaError) {
      return {
        ok: false,
        code: "",
        declarations: [],
        error: { message: error.message, line: error.line, column: error.column },
      };
    }
    return {
      ok: false,
      code: "",
      declarations: [],
      error: { message: error instanceof Error ? error.message : String(error) },
    };
  }

  const declarations: KuzaDeclaration[] = [];
  const functions = new Map<string, KuzaDeclaration>();
  const funcNodes: AST.FuncDecl[] = [];
  for (const statement of program.body) {
    if (statement.kind !== "FuncDecl") continue;
    funcNodes.push(statement);
    const isView = statement.view === true;
    const declaration: KuzaDeclaration = {
      name: statement.name,
      kind: isView ? "view" : "function",
      params: statement.params.map((param) => ({
        name: param.name,
        type: "any",
        optional: param.default !== undefined,
      })),
      returns: "void",
      async: statement.async === true,
    };
    declarations.push(declaration);
    functions.set(statement.name, declaration);
  }

  // Стабилизируем async-статус: функция может вызывать другую async-функцию.
  for (let pass = 0; pass < funcNodes.length + 1; pass++) {
    let changed = false;
    for (const node of funcNodes) {
      const declaration = functions.get(node.name)!;
      const next = node.async === true || usesAsync(node.body, functions);
      if (next !== declaration.async) {
        declaration.async = next;
        changed = true;
      }
    }
    if (!changed) break;
  }

  for (const node of funcNodes) {
    const declaration = functions.get(node.name)!;
    if (declaration.kind === "view") {
      declaration.returns = "void";
      continue;
    }
    const vars = new Map<string, string>();
    for (const param of node.params) vars.set(param.name, "any");
    declaration.returns = inferStatements(node.body, { vars, functions });
  }

  const lines: string[] = [
    "// Generated by Kuza (`kuza types`). Do not edit by hand.",
    "// Types are intentionally conservative: any where Kuza cannot infer a type.",
    "",
  ];
  const views: string[] = [];
  for (const declaration of declarations) {
    const params = declaration.params
      .map((param) => `${param.name}${param.optional ? "?" : ""}: ${param.type}`)
      .join(", ");
    const returnType = declaration.async
      ? declaration.kind === "view"
        ? "Promise<void>"
        : /^Promise</.test(declaration.returns)
          ? declaration.returns
          : `Promise<${declaration.returns}>`
      : declaration.returns;
    if (declaration.kind === "view") {
      lines.push("/** Kuza view (mounted in the DOM when run in a browser). */");
      lines.push(`export declare function ${declaration.name}(${params}): ${returnType};`);
      views.push(declaration.name);
    } else {
      lines.push(`export declare function ${declaration.name}(${params}): ${returnType};`);
    }
  }
  if (views.length > 0) {
    lines.push("");
    lines.push(`export declare const __kuzaViews: ${views.map((name) => JSON.stringify(name)).join(" | ")}[];`);
  }
  lines.push("");
  const diagnostics: DtsDiagnostic[] = [];
  for (const declaration of declarations) {
    for (const param of declaration.params) {
      if (param.type === "any") {
        diagnostics.push({
          severity: "info",
          message: `${declaration.name}: type of parameter "${param.name}" is not inferred (any).`,
        });
      }
    }
    if (!declaration.async && declaration.returns === "any") {
      diagnostics.push({
        severity: "info",
        message: `${declaration.name}: return type is not inferred (any).`,
      });
    }
  }
  return { ok: true, code: lines.join("\n"), declarations, diagnostics };
}

export interface DtsExport {
  name: string;
  kind: "interface" | "type" | "function" | "const" | "class" | "enum" | "namespace" | "unknown";
  generics: string[];
  signature: string;
  /** Для interface: поля верхнего уровня (имя → тип). */
  members?: Record<string, string>;
}

export interface DtsSummary {
  filename?: string;
  exports: DtsExport[];
  features: {
    generics: boolean;
    unions: boolean;
    intersections: boolean;
    mappedTypes: boolean;
    conditionalTypes: boolean;
    templateLiteralTypes: boolean;
    optionalProperties: boolean;
    indexSignatures: boolean;
    callSignatures: boolean;
    overloads: boolean;
    exportEquals: boolean;
    globalDeclarations: boolean;
    typeofTypes: boolean;
    importTypes: string[];
    imports: string[];
    moduleDeclarations: string[];
    defaultExport: boolean;
    reexports: string[];
    typeOnlyImports: string[];
  };
  /** Имена типов, на которые ссылаются объявления, но которые не найдены. */
  unresolvedTypes: string[];
  errors: string[];
}

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of text) {
    if ("<({[".includes(char)) depth++;
    if (">)}]".includes(char)) depth = Math.max(0, depth - 1);
    if (char === separator && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

interface TypeAlias {
  name: string;
  generics: string;
  text: string;
}

/** Собрать `type X = ...;` с балансировкой скобок (объектные типы содержат `;`). */
function extractTypeAliases(source: string): TypeAlias[] {
  const aliases: TypeAlias[] = [];
  const pattern = /(?:export\s+)?(?:declare\s+)?type\s+([A-Za-z_$][\w$]*)(<[^>=]*>)?\s*=/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source))) {
    let index = pattern.lastIndex;
    let depth = 0;
    let text = "";
    for (; index < source.length; index++) {
      const char = source[index]!;
      if ("<({[".includes(char)) depth++;
      else if (">)}]".includes(char)) depth = Math.max(0, depth - 1);
      if (char === ";" && depth === 0) break;
      text += char;
    }
    aliases.push({
      name: match[1]!,
      generics: match[2] ?? "",
      text: text.replace(/\s+/g, " ").trim(),
    });
    pattern.lastIndex = index + 1;
  }
  return aliases;
}

const TYPE_KEYWORDS = new Set([
  "string",
  "number",
  "boolean",
  "any",
  "unknown",
  "never",
  "void",
  "null",
  "undefined",
  "object",
  "symbol",
  "bigint",
  "true",
  "false",
  "this",
  "keyof",
  "infer",
  "readonly",
  "extends",
  "in",
  "out",
  "const",
  "unique",
  "asserts",
  "is",
  "typeof",
  "import",
  "default",
  "new",
  "abstract",
  "declare",
  "module",
  "namespace",
  "global",
  "export",
  "from",
  "as",
  "of",
]);

const BUILTIN_TYPES = new Set([
  "Array",
  "ReadonlyArray",
  "Promise",
  "PromiseLike",
  "Record",
  "Partial",
  "Required",
  "Readonly",
  "Pick",
  "Omit",
  "Exclude",
  "Extract",
  "NonNullable",
  "Parameters",
  "ReturnType",
  "InstanceType",
  "ConstructorParameters",
  "Awaited",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "Date",
  "RegExp",
  "Error",
  "Function",
  "Object",
  "String",
  "Number",
  "Boolean",
  "Symbol",
  "BigInt",
  "JSON",
  "Math",
  "Iterable",
  "Iterator",
  "AsyncIterable",
  "Generator",
  "AsyncGenerator",
  "IterableIterator",
  "JSX",
  "Element",
  "Node",
  "HTMLElement",
  "Event",
  "URL",
  "Buffer",
  "Uint8Array",
  "ArrayBuffer",
  "SharedArrayBuffer",
  "DataView",
  "Int8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Uint16Array",
  "Int32Array",
  "Uint32Array",
  "Float32Array",
  "Float64Array",
  "BigInt64Array",
  "BigUint64Array",
  "PropertyKey",
  "ThisType",
  "NoInfer",
  "Uppercase",
  "Lowercase",
  "Capitalize",
  "Uncapitalize",
]);

/** Имена типов, на которые ссылаются сигнатуры, но которые нигде не объявлены. */
function collectUnresolvedTypes(summary: DtsSummary): string[] {
  const known = new Set<string>([
    ...summary.exports.map((item) => item.name),
    ...BUILTIN_TYPES,
    ...TYPE_KEYWORDS,
  ]);
  const unresolved = new Set<string>();
  for (const item of summary.exports) {
    for (const generic of item.generics) {
      const name = generic.split(/[\s=]/)[0];
      if (name) known.add(name);
    }
    const signature = item.signature.replace(/"[^"]*"|'[^']*'/g, '""');
    for (const match of signature.matchAll(/\b[A-Z][A-Za-z0-9_$]*\b/g)) {
      const name = match[0];
      if (!known.has(name)) unresolved.add(name);
    }
  }
  return [...unresolved].sort();
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
}

function extractBlock(source: string, openIndex: number): { body: string; end: number } | null {
  const open = source.indexOf("{", openIndex);
  if (open < 0) return null;
  let depth = 0;
  for (let index = open; index < source.length; index++) {
    const char = source[index];
    if (char === "{") depth++;
    else if (char === "}") {
      depth--;
      if (depth === 0) return { body: source.slice(open + 1, index), end: index + 1 };
    }
  }
  return null;
}

function parseInterfaceMembers(body: string): Record<string, string> {
  const members: Record<string, string> = {};
  const clean = stripComments(body).replace(/\r/g, "");
  let depth = 0;
  let current = "";
  const chunks: string[] = [];
  for (const char of clean) {
    if ("{([<".includes(char)) depth++;
    if ("})]>".includes(char)) depth = Math.max(0, depth - 1);
    if (char === ";" && depth === 0) {
      if (current.trim()) chunks.push(current.trim());
      current = "";
    } else if (char === "\n" && depth === 0) {
      // Перенос строки тоже разделяет поля, если нет точки с запятой.
      if (current.includes(":") && current.trim()) {
        chunks.push(current.trim());
        current = "";
      } else {
        current += " ";
      }
    } else {
      current += char;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  for (const chunk of chunks) {
    const method = chunk.match(
      /^(?:readonly\s+)?([A-Za-z_$][\w$]*|"[^"]+"|'[^']+')\??\s*(\([^)]*\))?\s*:\s*([\s\S]+)$/,
    );
    if (!method) continue;
    const name = method[1]!.replace(/^["']|["']$/g, "");
    const args = method[2];
    const type = method[3]!.replace(/\s+/g, " ").trim();
    members[name] = args ? `${args} => ${type}` : type;
  }
  return members;
}

function parseGenerics(prefix: string): string[] {
  const match = prefix.match(/<([^>]*)>/);
  if (!match) return [];
  return splitTopLevel(match[1]!, ",").map((item) => item.replace(/\s+/g, " ").trim());
}

/**
 * Разобрать `.d.ts` без TypeScript-компилятора: достаточно для диагностики
 * «какие типы экспортирует пакет и какие языковые возможности использует».
 */
export function analyzeDts(source: string, filename?: string): DtsSummary {
  const clean = stripComments(source);
  const summary: DtsSummary = {
    filename,
    exports: [],
    features: {
      generics: false,
      unions: false,
      intersections: false,
      mappedTypes: false,
      conditionalTypes: false,
      templateLiteralTypes: false,
      optionalProperties: false,
      indexSignatures: false,
      callSignatures: false,
      overloads: false,
      exportEquals: false,
      globalDeclarations: false,
      typeofTypes: false,
      importTypes: [],
      imports: [],
      moduleDeclarations: [],
      defaultExport: false,
      reexports: [],
      typeOnlyImports: [],
    },
    unresolvedTypes: [],
    errors: [],
  };
  const exportedNames = new Set<string>();

  // Общие синтаксические возможности, независимые от конкретного объявления.
  if (/\{\s*\[[A-Za-z_$][\w$]*\s+in\s+/.test(clean)) summary.features.mappedTypes = true;
  if (/\bextends\b[^;]*\?[^;]*:/.test(clean)) summary.features.conditionalTypes = true;
  if (/`[^`]*\$\{[^}]*\}[^`]*`/.test(clean)) summary.features.templateLiteralTypes = true;
  if (/\btypeof\s+[A-Za-z_$]/.test(clean)) summary.features.typeofTypes = true;
  if (/^\s*export\s*=/m.test(clean) || /\bexport\s*=/.test(clean)) summary.features.exportEquals = true;
  for (const match of clean.matchAll(/\bdeclare\s+global\b/g)) {
    void match;
    summary.features.globalDeclarations = true;
  }
  for (const match of clean.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)) {
    summary.features.importTypes.push(match[1]!);
  }

  // import ... from "pkg": собираем имена, чтобы не считать их неизвестными типами.
  const importPattern =
    /\bimport\s+(?:type\s+)?(?:([A-Za-z_$][\w$]*)\s*,?\s*)?(?:\{([^}]*)\})?\s*(?:from\s+)?["']([^"']+)["']/g;
  for (const match of clean.matchAll(importPattern)) {
    summary.features.imports.push(match[3]!);
    if (match[1]) exportedNames.add(match[1]);
    for (const part of (match[2] ?? "").split(",")) {
      const name = part.trim().replace(/^type\s+/, "").split(/\s+as\s+/).pop()?.trim();
      if (name) exportedNames.add(name);
    }
  }

  const modulePattern = /(?:declare\s+)?module\s+["']([^"']+)["']\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = modulePattern.exec(clean))) {
    summary.features.moduleDeclarations.push(match[1]!);
  }

  if (/\bexport\s+default\b/.test(clean)) {
    summary.features.defaultExport = true;
    summary.exports.push({ name: "default", kind: "unknown", generics: [], signature: "export default" });
  }

  const interfacePattern = /(?:export\s+)?(?:declare\s+)?interface\s+([A-Za-z_$][\w$]*)(<[^>{]*>)?(?:\s+extends\s+([^{]+))?\s*\{/g;
  while ((match = interfacePattern.exec(clean))) {
    const name = match[1]!;
    const generics = parseGenerics(match[2] ?? "");
    const block = extractBlock(clean, match.index);
    if (!block) {
      summary.errors.push(`interface ${name}: unclosed brace`);
      continue;
    }
    const members = parseInterfaceMembers(block.body);
    summary.exports.push({
      name,
      kind: "interface",
      generics,
      signature: `interface ${name}${match[2] ?? ""}${match[3] ? ` extends ${match[3].trim()}` : ""}`,
      members,
    });
    exportedNames.add(name);
    if (generics.length > 0) summary.features.generics = true;
    if (/\|/.test(block.body)) summary.features.unions = true;
    if (/&/.test(block.body)) summary.features.intersections = true;
    if (/[A-Za-z_$][\w$]*\?\s*:/.test(block.body)) summary.features.optionalProperties = true;
    if (/\[\s*[A-Za-z_$][\w$]*\s*:/.test(block.body)) summary.features.indexSignatures = true;
    if (/^\s*\([^)]*\)\s*:/m.test(block.body)) summary.features.callSignatures = true;
  }

  for (const alias of extractTypeAliases(clean)) {
    const name = alias.name;
    const generics = parseGenerics(alias.generics);
    const typeText = alias.text;
    if (/\|/.test(typeText)) summary.features.unions = true;
    if (/&/.test(typeText)) summary.features.intersections = true;
    if (generics.length > 0) summary.features.generics = true;
    if (/\{\s*\[[A-Za-z_$][\w$]*\s+in\s+/.test(typeText)) summary.features.mappedTypes = true;
    if (/\bextends\b[^?]*\?/.test(typeText)) summary.features.conditionalTypes = true;
    if (/`[^`]*\$\{/.test(typeText)) summary.features.templateLiteralTypes = true;
    summary.exports.push({
      name,
      kind: "type",
      generics,
      signature: `type ${name}${alias.generics} = ${typeText}`,
    });
    exportedNames.add(name);
  }

  const functionPattern = /(?:export\s+)?(?:declare\s+)?function\s+([A-Za-z_$][\w$]*)(<[^>(]*>)?\s*\(([^)]*)\)\s*:\s*([^;{]+)(?:;|\{)/g;
  const functionNames = new Set<string>();
  while ((match = functionPattern.exec(clean))) {
    const name = match[1]!;
    const generics = parseGenerics(match[2] ?? "");
    const params = match[3]!.replace(/\s+/g, " ").trim();
    const returns = match[4]!.replace(/\s+/g, " ").trim();
    if (generics.length > 0) summary.features.generics = true;
    if (functionNames.has(name)) summary.features.overloads = true;
    functionNames.add(name);
    summary.exports.push({
      name,
      kind: "function",
      generics,
      signature: `function ${name}${match[2] ?? ""}(${params}): ${returns}`,
    });
    exportedNames.add(name);
  }

  const constPattern = /(?:export\s+)?(?:declare\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)(?:\s*:\s*([^;=]+))?/g;
  while ((match = constPattern.exec(clean))) {
    const name = match[1]!;
    if (match[2] && /\|/.test(match[2])) summary.features.unions = true;
    if (match[2] && /&/.test(match[2])) summary.features.intersections = true;
    if (/^[A-Z]/.test(name) && !exportedNames.has(name)) {
      summary.exports.push({ name, kind: "const", generics: [], signature: `const ${name}` });
      exportedNames.add(name);
    }
  }

  const classPattern = /(?:export\s+)?(?:declare\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)(<[^>{]*>)?/g;
  while ((match = classPattern.exec(clean))) {
    const name = match[1]!;
    const generics = parseGenerics(match[2] ?? "");
    if (generics.length > 0) summary.features.generics = true;
    summary.exports.push({ name, kind: "class", generics, signature: `class ${name}${match[2] ?? ""}` });
    exportedNames.add(name);
  }

  const enumPattern = /(?:export\s+)?(?:declare\s+)?(?:const\s+)?enum\s+([A-Za-z_$][\w$]*)/g;
  while ((match = enumPattern.exec(clean))) {
    summary.exports.push({ name: match[1]!, kind: "enum", generics: [], signature: `enum ${match[1]}` });
    exportedNames.add(match[1]!);
  }

  const namespacePattern = /(?:export\s+)?(?:declare\s+)?namespace\s+([A-Za-z_$][\w$]*)\s*\{/g;
  while ((match = namespacePattern.exec(clean))) {
    summary.exports.push({ name: match[1]!, kind: "namespace", generics: [], signature: `namespace ${match[1]}` });
    exportedNames.add(match[1]!);
  }

  const exportListPattern = /export\s*\{([^}]+)\}(?:\s*from\s*["']([^"']+)["'])?/g;
  while ((match = exportListPattern.exec(clean))) {
    for (const part of match[1]!.split(",")) {
      const trimmed = part.trim().replace(/^type\s+/, "");
      if (!trimmed) continue;
      const [local, alias] = trimmed.split(/\s+as\s+/);
      const name = (alias ?? local ?? "").trim();
      if (!name) continue;
      if (!exportedNames.has(name)) {
        summary.exports.push({
          name,
          kind: "unknown",
          generics: [],
          signature: match[2] ? `export { ${trimmed} } from "${match[2]}"` : `export { ${trimmed} }`,
        });
        exportedNames.add(name);
      }
    }
    if (match[2]) summary.features.reexports.push(match[2]);
  }

  const starPattern = /export\s+\*\s+(?:as\s+([A-Za-z_$][\w$]*)\s+)?from\s+["']([^"']+)["']/g;
  while ((match = starPattern.exec(clean))) {
    summary.features.reexports.push(match[2]!);
    if (match[1]) {
      summary.exports.push({
        name: match[1],
        kind: "namespace",
        generics: [],
        signature: `export * as ${match[1]} from "${match[2]}"`,
      });
    }
  }

  const importTypePattern = /import\s+type\s+[^;]+;/g;
  let importMatch: RegExpExecArray | null;
  while ((importMatch = importTypePattern.exec(clean))) {
    summary.features.typeOnlyImports.push(importMatch[0].replace(/\s+/g, " ").trim());
  }

  summary.unresolvedTypes = collectUnresolvedTypes(summary);
  return summary;
}

export interface TypeEntryDiagnosis {
  specifier: string;
  packageName: string;
  subpath: string;
  entry: ResolvedEntry | null;
  typesAvailable: boolean;
  /** Откуда реально взят .d.ts, если это @types-пакет. */
  typesPackage?: string;
  /** Тип найден производно (index.d.ts), а не объявлен явно: файл может отсутствовать. */
  uncertain?: boolean;
  /** Что проверили по порядку: объясняет, почему типов нет. */
  attempts: string[];
  message: string;
}

export interface TypesResolveOptions {
  /** Прочитать package.json пакета из node_modules (инъекция, чтобы ядро не зависело от fs). */
  readPackage?: (packageName: string) => PackageJsonLike | null;
}

/** Разрешить typesVersions-маппинг для subpath. */
function resolveTypesVersions(
  typesVersions: Record<string, Record<string, string[]>>,
  subpath: string,
): string | null {
  const mapping = Object.values(typesVersions)[0];
  if (!mapping) return null;
  const key = subpath === "." ? "*" : subpath.replace(/^\.\//, "");
  const candidates = [mapping[key], mapping["*"]].filter((value): value is string[] => Array.isArray(value));
  for (const targets of candidates) {
    for (const target of targets) {
      if (subpath === "." && !target.includes("*")) return target;
      if (subpath !== "." && target.includes("*")) return target.replace("*", key);
      if (subpath !== "." && !target.includes("*") && target.includes(key)) return target;
    }
  }
  return null;
}

function typesPackageName(packageName: string): string {
  if (packageName.startsWith("@")) {
    const [scope, name] = packageName.slice(1).split("/");
    return `@types/${scope}__${name}`;
  }
  return `@types/${packageName}`;
}

/** Найти файл типов для спецификатора пакета по его package.json. */
export function diagnoseTypesEntry(
  manifest: PackageJsonLike,
  specifier: string,
  options: TypesResolveOptions = {},
): TypeEntryDiagnosis {
  const parsed = parsePackageSpecifier(specifier);
  if (!parsed) {
    return {
      specifier,
      packageName: "",
      subpath: ".",
      entry: null,
      typesAvailable: false,
      attempts: ["Relative path or URL: package.json is not used"],
      message: "This is not a package from node_modules (relative path or URL).",
    };
  }
  const attempts: string[] = [];
  let entry: ResolvedEntry | null = null;
  // typesVersions в TypeScript имеет приоритет над types/exports.
  if (manifest.typesVersions) {
    const mapped = resolveTypesVersions(
      manifest.typesVersions as Record<string, Record<string, string[]>>,
      parsed.subpath,
    );
    if (mapped) {
      entry = { target: mapped, source: "typesVersions", format: "types", subpath: parsed.subpath };
      attempts.push(`typesVersions → ${mapped}`);
    } else {
      attempts.push("typesVersions: no matches");
    }
  }
  if (!entry) {
    entry = resolvePackageEntry(manifest, parsed.subpath, { types: true });
    if (entry) {
      attempts.push(
        entry.source === "derived-types"
          ? `package.json: derived candidate ${entry.target} (file existence not checked)`
          : `package.json: ${entry.source} → ${entry.target}`,
      );
    } else {
      attempts.push("package.json: exports/types gave no types file for this subpath");
    }
  }

  let typesPackage: string | undefined;
  const authoritative = !!entry && ["exports", "types", "typesVersions"].includes(entry.source);
  if (!authoritative && options.readPackage) {
    const name = typesPackageName(parsed.packageName);
    const typesManifest = options.readPackage(name);
    if (typesManifest) {
      const typesEntry = resolvePackageEntry(typesManifest, parsed.subpath, { types: true });
      const target =
        typesEntry?.format === "types" && typesEntry.source !== "derived-types"
          ? typesEntry.target
          : parsed.subpath === "."
            ? "index.d.ts"
            : `${parsed.subpath.replace(/^\.\//, "")}.d.ts`;
      entry = { target, source: "@types", format: "types", subpath: parsed.subpath };
      typesPackage = name;
      attempts.push(`${name} → ${target}`);
    } else {
      attempts.push(`${name}: not installed`);
    }
  }

  const typesAvailable = !!entry && entry.format === "types";
  const uncertain = !!entry && entry.source === "derived-types";
  return {
    specifier,
    packageName: parsed.packageName,
    subpath: parsed.subpath,
    entry,
    typesAvailable,
    ...(uncertain ? { uncertain } : {}),
    ...(typesPackage ? { typesPackage } : {}),
    attempts,
    message: typesAvailable
      ? uncertain
        ? `Types are not declared explicitly: candidate ${entry!.target} (file may be missing).`
        : `Types found: ${entry!.target} (${entry!.source})`
      : "Package declares no types; for TypeScript an @types package or a local .d.ts is needed.",
  };
}

export interface DtsDiagnostic {
  severity: "error" | "warning" | "info";
  message: string;
}

/** Проверить, что .d.ts не пуст и содержит ожидаемые экспорты. */
export function validateDeclarations(dts: string, expectedExports: string[] = []): DtsDiagnostic[] {
  const summary = analyzeDts(dts);
  const diagnostics: DtsDiagnostic[] = [];
  if (summary.exports.length === 0) {
    diagnostics.push({ severity: "warning", message: "No exports found in the .d.ts." });
  }
  const names = new Set(summary.exports.map((item) => item.name));
  for (const expected of expectedExports) {
    if (!names.has(expected)) {
      diagnostics.push({
        severity: "error",
        message: `Expected export "${expected}" not found in the .d.ts.`,
      });
    }
  }
  for (const error of summary.errors) diagnostics.push({ severity: "error", message: error });
  for (const name of summary.unresolvedTypes) {
    diagnostics.push({
      severity: "warning",
      message: `Type "${name}" not found among the exports, imports and built-in TypeScript types.`,
    });
  }
  return diagnostics;
}
