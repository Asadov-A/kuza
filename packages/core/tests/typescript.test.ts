import { describe, expect, it } from "vitest";
import {
  analyzeDts,
  diagnoseTypesEntry,
  generateDeclarations,
  validateDeclarations,
} from "../dist/index.js";

describe("TypeScript interop: генерация .d.ts", () => {
  it("генерирует объявления для sync/async функций, лямбд и view", () => {
    const source = [
      "func add<a, b> >> [",
      "  return a + b;",
      "];",
      "async func load<id> >> [",
      "  wait >> 1;",
      "  return \"user:\" + id;",
      "];",
      "func wrap<x> >> [",
      "  return (y) -> x + y;",
      "];",
      "view Card<item> >> [",
      "  log >> item;",
      "];",
    ].join("\n");
    const result = generateDeclarations(source, { filename: "demo.kuza" });
    expect(result.ok).toBe(true);
    expect(result.code).toContain("export declare function add(a: any, b: any): any;");
    expect(result.code).toContain("export declare function load(id: any): Promise<string>;");
    expect(result.code).toContain("export declare function wrap(x: any): (y: any) => any;");
    expect(result.code).toContain("export declare function Card(item: any): void;");
    expect(result.code).toContain("__kuzaViews");
    expect(result.declarations.find((item) => item.name === "load")).toMatchObject({
      async: true,
      kind: "function",
    });
    expect(result.declarations.find((item) => item.name === "Card")).toMatchObject({ kind: "view" });
  });

  it("выводит объекты, массивы и boolean из выражений", () => {
    const result = generateDeclarations(
      [
        "func user<> >> [",
        "  :record = { name: \"Ava\", age: 22, active: true };",
        "  return record;",
        "];",
        "func flags<> >> [",
        "  return [1, 2, 3];",
        "];",
      ].join("\n"),
    );
    expect(result.ok).toBe(true);
    expect(result.code).toContain("function user(): { name: string; age: number; active: boolean }");
    expect(result.code).toContain("function flags(): number[]");
  });

  it("делает функцию async при вызове другой async-функции", () => {
    const result = generateDeclarations(
      [
        "func base<> >> [ wait >> 1; return 1; ];",
        "func wrapper<> >> [ return base<>; ];",
      ].join("\n"),
    );
    expect(result.ok).toBe(true);
    expect(result.code).toContain("export declare function base(): Promise<number>;");
    expect(result.code).toContain("export declare function wrapper(): Promise<number>;");
  });

  it("возвращает ошибку разбора для невалидного исходника", () => {
    const result = generateDeclarations("func broken<> >> [");
    expect(result.ok).toBe(false);
    expect(result.code).toBe("");
    expect(result.error?.message).toBeTruthy();
  });

  it("выводит поля объектов, length, индексацию, методы и типы команд", () => {
    const result = generateDeclarations(
      [
        "func demo<items> >> [",
        '  :user = { name: "Ava", tags: [1, 2] };',
        "  :name = user.name;",
        "  :size = len >> name;",
        "  :first = user.tags[0];",
        '  :joined = join >> <user.tags, ",">;',
        "  :upper = upper >> name;",
        "  :lambda = (x) -> x + 1;",
        "  :called = lambda<2>;",
        "  :mapped = user.tags.map<(n) -> n * 2>;",
        "  return [name, size, first, joined, upper, called, mapped];",
        "];",
      ].join("\n"),
    );
    expect(result.ok).toBe(true);
    expect(result.code).toContain("function demo(items: any):");
    expect(result.code).toContain("string | number");
    expect(result.code).toContain("number[]");
  });

  it("сообщает, какие параметры и возвраты остались any", () => {
    const result = generateDeclarations("func f<x> >> [ return x.missing; ];");
    expect(result.ok).toBe(true);
    expect(result.code).toContain("function f(x: any): any");
    const messages = (result.diagnostics ?? []).map((item) => item.message).join("\n");
    expect(messages).toContain('type of parameter "x" is not inferred');
    expect(messages).toContain("return type is not inferred");
  });
});

describe("TypeScript interop: разбор и диагностика .d.ts", () => {
  const dts = `
    import type { Foo } from "./foo";
    interface Base { id: string }
    export interface Box<T extends object> extends Base {
      value: T;
      map<U>(fn: (x: T) => U): Box<U>;
    }
    export type Id = string | number;
    export type Merged = Base & { extra: boolean };
    export declare function load<T>(id: string): Promise<T>;
    export declare const version: string;
    export * from "./reexport";
    export { helper as renamed } from "./helpers";
    declare module "virtual:pkg" {
      export const virtual: true;
    }
    export default Box;
  `;

  it("извлекает экспорты, generics, unions, intersections, модули и re-exports", () => {
    const summary = analyzeDts(dts, "index.d.ts");
    expect(summary.filename).toBe("index.d.ts");
    const byName = Object.fromEntries(summary.exports.map((item) => [item.name, item]));
    expect(byName.Box).toMatchObject({ kind: "interface", generics: ["T extends object"] });
    expect(byName.Box?.members?.value).toBe("T");
    expect(byName.Id).toMatchObject({ kind: "type", signature: "type Id = string | number" });
    expect(byName.load).toMatchObject({ kind: "function", generics: ["T"] });
    expect(byName.renamed).toBeTruthy();
    expect(byName.default).toBeTruthy();
    expect(summary.features.generics).toBe(true);
    expect(summary.features.unions).toBe(true);
    expect(summary.features.intersections).toBe(true);
    expect(summary.features.defaultExport).toBe(true);
    expect(summary.features.moduleDeclarations).toContain("virtual:pkg");
    expect(summary.features.reexports).toEqual(expect.arrayContaining(["./reexport", "./helpers"]));
    expect(summary.features.typeOnlyImports).toHaveLength(1);
  });

  it("валидирует объявления и находит отсутствующие экспорты", () => {
    const diagnostics = validateDeclarations(dts, ["Box", "missing"]);
    expect(diagnostics).toEqual([
      expect.objectContaining({ severity: "error", message: expect.stringContaining("missing") }),
    ]);
    expect(validateDeclarations("// empty")).toEqual([
      expect.objectContaining({ severity: "warning" }),
    ]);
  });

  it("находит файл типов по package.json exports/types", () => {
    const manifest = {
      name: "typed-pkg",
      type: "module",
      exports: {
        ".": {
          types: "./dist/index.d.ts",
          import: "./dist/index.js",
        },
        "./sub": "./dist/sub.js",
      },
      types: "./dist/fallback.d.ts",
    };
    const root = diagnoseTypesEntry(manifest, "typed-pkg");
    expect(root).toMatchObject({
      packageName: "typed-pkg",
      subpath: ".",
      typesAvailable: true,
      entry: { target: "./dist/index.d.ts", format: "types" },
    });
    expect(root.message).toContain("./dist/index.d.ts");

    const sub = diagnoseTypesEntry(manifest, "typed-pkg/sub");
    expect(sub.typesAvailable).toBe(false);
    expect(sub.message).toContain("@types");

    const local = diagnoseTypesEntry(manifest, "./local");
    expect(local.typesAvailable).toBe(false);
  });

  it("распознаёт продвинутые конструкции .d.ts", () => {
    const complex = `
      import { Key } from "./keys";
      export type Wrapped<T> = { value: T; meta: { done: boolean } };
      export type Mapped = { [K in keyof Wrapped<number>]: Wrapped<number>[K] };
      export type Cond<T> = T extends string ? "text" : "other";
      export type Tpl = \`id-\${string}\`;
      export interface Options {
        name?: string;
        [key: string]: unknown;
        (input: string): number;
      }
      export declare function parse(input: string): number;
      export declare function parse(input: number): number;
      export declare const tag: typeof parse;
      type Imported = import("./other").Other;
      declare global { interface Window { kuza: true } }
      export = Options;
    `;
    const summary = analyzeDts(complex);
    expect(summary.features.mappedTypes).toBe(true);
    expect(summary.features.conditionalTypes).toBe(true);
    expect(summary.features.templateLiteralTypes).toBe(true);
    expect(summary.features.optionalProperties).toBe(true);
    expect(summary.features.indexSignatures).toBe(true);
    expect(summary.features.callSignatures).toBe(true);
    expect(summary.features.overloads).toBe(true);
    expect(summary.features.exportEquals).toBe(true);
    expect(summary.features.globalDeclarations).toBe(true);
    expect(summary.features.typeofTypes).toBe(true);
    expect(summary.features.importTypes).toContain("./other");
    const wrapped = summary.exports.find((item) => item.name === "Wrapped");
    expect(wrapped?.signature).toContain("meta: { done: boolean }");
    expect(summary.unresolvedTypes).not.toContain("Key");
    expect(summary.unresolvedTypes).toContain("Other");
  });

  it("диагностирует неразрешённые типы, а не молчит", () => {
    const broken = "export type Broken = Missing;";
    const summary = analyzeDts(broken);
    expect(summary.unresolvedTypes).toEqual(["Missing"]);
    const diagnostics = validateDeclarations(broken);
    expect(diagnostics).toContainEqual(
      expect.objectContaining({ severity: "warning", message: expect.stringContaining("Missing") }),
    );
  });

  it("разрешает typesVersions и @types-пакет через инъекцию", () => {
    const manifest = {
      name: "legacy-pkg",
      types: "./wrong.d.ts",
      typesVersions: { "*": { "*": ["types/index.d.ts"], sub: ["types/sub.d.ts"] } },
    };
    const root = diagnoseTypesEntry(manifest, "legacy-pkg");
    expect(root.entry).toMatchObject({ source: "typesVersions", target: "types/index.d.ts" });
    const sub = diagnoseTypesEntry(manifest, "legacy-pkg/sub");
    expect(sub.entry).toMatchObject({ source: "typesVersions", target: "types/sub.d.ts" });

    const atTypes = diagnoseTypesEntry({ name: "untyped" }, "untyped", {
      readPackage: (name) => (name === "@types/untyped" ? { name, types: "index.d.ts" } : null),
    });
    expect(atTypes.typesAvailable).toBe(true);
    expect(atTypes.typesPackage).toBe("@types/untyped");
    expect(atTypes.entry).toMatchObject({ source: "@types", target: "index.d.ts" });

    const missing = diagnoseTypesEntry({ name: "untyped" }, "untyped", { readPackage: () => null });
    expect(missing.typesAvailable).toBe(true); // производный кандидат index.d.ts
    expect(missing.uncertain).toBe(true);
    expect(missing.attempts.join(" ")).toContain("@types/untyped: not installed");
  });
});
