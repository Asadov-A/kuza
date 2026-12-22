import { describe, expect, it } from "vitest";
import {
  analyzeDependencies,
  classifyModule,
  detectRuntimeFeatures,
  detectVersionConflict,
  interopModule,
  listExportTargets,
  parsePackageSpecifier,
  resolvePackageEntry,
  satisfiesVersionRange,
} from "../dist/index.js";

describe("interop: классификация и разворачивание модулей", () => {
  it("распознаёт default-функцию, default-объект, named-only и mixed", () => {
    const cjs = Object.assign(
      function dayjs() {
        return "called";
      },
      { extend: () => {} },
    );
    expect(classifyModule({ default: cjs, extend: cjs.extend }).kind).toBe("default-function");
    expect(classifyModule({ default: { a: 1 } }).kind).toBe("default-object");
    expect(classifyModule({ z: 1, obj: () => {} }).kind).toBe("named-only");
    expect(classifyModule({ default: { a: 1 }, b: 2 }).kind).toBe("mixed");
    expect(classifyModule({ default: 42 }).kind).toBe("default-primitive");
    expect(classifyModule({}).kind).toBe("empty");
  });

  it("auto выбирает default, если он покрывает именованные экспорты", () => {
    const fn = Object.assign(() => "x", { version: "1" });
    const picked = interopModule({ default: fn, version: "1" });
    expect(picked.strategy).toBe("default");
    expect(picked.value).toBe(fn);

    const ns = { default: { a: 1 }, b: 2 };
    const kept = interopModule(ns);
    expect(kept.strategy).toBe("namespace");
    expect(kept.value).toBe(ns);
  });

  it("поддерживает явные режимы default / namespace / named", () => {
    const mod = { default: { a: 1 }, b: 2 };
    expect(interopModule(mod, "namespace").value).toBe(mod);
    expect(interopModule(mod, "named").value).toBe(mod);
    expect(interopModule(mod, "default").value).toEqual({ a: 1 });
    expect(interopModule({ b: 2 }, "default").value).toEqual({ b: 2 });
  });
});

describe("interop: package.json exports / условия / типы", () => {
  const manifest = {
    name: "demo",
    type: "module",
    main: "./main.cjs",
    module: "./esm.js",
    types: "./types/index.d.ts",
    exports: {
      ".": {
        types: "./dist/index.d.ts",
        import: "./dist/index.js",
        require: "./dist/index.cjs",
        default: "./dist/index.js",
      },
      "./feature": "./dist/feature.js",
      "./utils/*": "./dist/utils/*.js",
      "./internal/*": {
        node: "./dist/internal/*.cjs",
        default: "./dist/internal/*.js",
      },
      "./package.json": "./package.json",
    },
  };

  it("разбирает имена пакетов и подпути, включая scope", () => {
    expect(parsePackageSpecifier("zod")).toEqual({ packageName: "zod", subpath: ".", raw: "zod" });
    expect(parsePackageSpecifier("@scope/pkg/utils/x")).toEqual({
      packageName: "@scope/pkg",
      subpath: "./utils/x",
      raw: "@scope/pkg/utils/x",
    });
    expect(parsePackageSpecifier("./local")).toBeNull();
  });

  it("выбирает экспорт по условиям и подпути", () => {
    expect(resolvePackageEntry(manifest, ".")).toMatchObject({
      target: "./dist/index.js",
      source: "exports",
      format: "esm",
    });
    expect(resolvePackageEntry(manifest, ".", { conditions: ["require", "node"] })).toMatchObject({
      target: "./dist/index.cjs",
      condition: "require",
    });
    expect(resolvePackageEntry(manifest, "./feature")).toMatchObject({
      target: "./dist/feature.js",
      source: "exports",
    });
    expect(resolvePackageEntry(manifest, "./utils/date")).toMatchObject({
      target: "./dist/utils/date.js",
    });
    expect(resolvePackageEntry(manifest, "./internal/a", { conditions: ["node"] })).toMatchObject({
      target: "./dist/internal/a.cjs",
      condition: "node",
    });
    expect(resolvePackageEntry(manifest, "./missing")).toBeNull();
  });

  it("находит типы из exports, поля types или производного .d.ts", () => {
    expect(resolvePackageEntry(manifest, ".", { types: true })).toMatchObject({
      target: "./dist/index.d.ts",
      source: "exports",
      format: "types",
    });
    expect(
      resolvePackageEntry({ name: "x", main: "./lib/main.js", types: "./lib/main.d.ts" }, ".", {
        types: true,
      }),
    ).toMatchObject({ target: "./lib/main.d.ts", source: "types" });
    expect(resolvePackageEntry({ name: "x", main: "./lib/main.js" }, ".", { types: true })).toMatchObject({
      target: "./lib/main.d.ts",
      source: "derived-types",
    });
  });

  it("делает fallback на module/main/browser и перечисляет все цели exports", () => {
    expect(resolvePackageEntry({ name: "x", main: "./main.js", module: "./esm.mjs" }, ".")).toMatchObject({
      target: "./esm.mjs",
      source: "module",
    });
    expect(
      resolvePackageEntry({ name: "x", main: "./main.js" }, ".", { conditions: ["browser"] }),
    ).toMatchObject({ target: "./main.js", source: "main" });
    const targets = listExportTargets(manifest.exports);
    expect(targets.map((entry) => entry.target)).toContain("./dist/index.cjs");
    expect(targets.map((entry) => entry.target)).toContain("./dist/utils/*.js");
  });
});

describe("interop: semver и диагностика зависимостей", () => {
  it("проверяет диапазоны npm", () => {
    expect(satisfiesVersionRange("4.6.7", "^4.0.0")).toBe(true);
    expect(satisfiesVersionRange("5.0.0", "^4.0.0")).toBe(false);
    expect(satisfiesVersionRange("1.11.23", "~1.11.0")).toBe(true);
    expect(satisfiesVersionRange("1.12.0", "~1.11.0")).toBe(false);
    expect(satisfiesVersionRange("0.2.5", "^0.2.3")).toBe(true);
    expect(satisfiesVersionRange("0.3.0", "^0.2.3")).toBe(false);
    expect(satisfiesVersionRange("2.0.0", "1.0.0 || >=2.0.0")).toBe(true);
    expect(satisfiesVersionRange("1.5.0", "1.0.0 - 1.6.0")).toBe(true);
  });

  it("находит конфликты версий и неудовлетворённые требования", () => {
    expect(
      detectVersionConflict([
        { source: "a", range: "^1.0.0", resolved: "1.2.0" },
        { source: "b", range: "^2.0.0", resolved: "2.0.0" },
      ]).length,
    ).toBeGreaterThan(0);
    expect(detectVersionConflict([{ source: "a", range: "^1.0.0", resolved: "1.2.0" }])).toEqual([]);
  });

  it("анализирует зависимости проекта, интеграции и peer/optional", () => {
    const report = analyzeDependencies({
      packageJson: {
        dependencies: { dayjs: "^1.11.0" },
        peerDependencies: { react: "^19.0.0" },
        peerDependenciesMeta: { react: { optional: true } },
      },
      installed: { dayjs: "1.11.23" },
      required: { zod: "^4.0.0" },
      peer: { react: "^19.0.0" },
    });
    const byName = Object.fromEntries(report.map((entry) => [entry.packageName, entry]));
    expect(byName.dayjs?.issues).toEqual([]);
    expect(byName.zod?.issues.join(" ")).toContain("is not installed");
    expect(byName.react?.peerOptional).toBe(true);
    expect(byName.react?.issues).toEqual([]);
  });

  it("определяет возможности рантайма", () => {
    const features = detectRuntimeFeatures({ browser: true, fetch: true });
    expect(features.browser).toBe(true);
    expect(features.fetch).toBe(true);
    expect(features.esm).toBe(true);
  });
});
