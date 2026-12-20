import { describe, expect, it } from "vitest";
import {
  COMPATIBILITY_LEVELS,
  checkAdapterCompatibility,
  createAdapterContext,
  defineAdapter,
  validateAdapter,
  type KuzaAdapter,
} from "../dist/index.js";

function validAdapter(overrides: Partial<KuzaAdapter> = {}): KuzaAdapter {
  return {
    apiVersion: 1,
    id: "acme-forms",
    name: "Acme Forms",
    version: "1.2.3",
    package: { name: "acme-forms", range: "^2.0.0", testedWith: "2.4.0" },
    compatibility: {
      level: "verified",
      kuza: "^0.5.0",
      node: ">=20",
      runtimeFeatures: ["esm", "fetch"],
    },
    runtime: { importMode: "auto" },
    build: { bundler: "kuza" },
    types: { source: "bundled" },
    files: [{ path: "kuza/integrations/acme-forms/demo.kuza", content: 'use "acme-forms";\n' }],
    docs: "docs/integrations/acme-forms.md",
    ...overrides,
  };
}

describe("adapter SDK: валидация декларации", () => {
  it("принимает корректный адаптер и возвращает его из defineAdapter", () => {
    const adapter = validAdapter();
    expect(validateAdapter(adapter)).toMatchObject({ valid: true, errors: [] });
    expect(defineAdapter(adapter)).toBe(adapter);
  });

  it("отклоняет неверный apiVersion, id, version и compatibility.level", () => {
    const report = validateAdapter({
      ...validAdapter(),
      apiVersion: 2,
      id: "Bad Id",
      version: "1.0",
      compatibility: { level: "works", kuza: "not a range?" },
    });
    expect(report.valid).toBe(false);
    const paths = report.errors.map((issue) => issue.path);
    expect(paths).toContain("apiVersion");
    expect(paths).toContain("id");
    expect(paths).toContain("version");
    expect(paths).toContain("compatibility.level");
    expect(paths).toContain("compatibility.kuza");
  });

  it("запрещает небезопасные пути файлов и некорректные хуки", () => {
    const report = validateAdapter(
      validAdapter({
        files: [
          { path: "../escape.kuza", content: "" },
          { path: "/absolute.kuza", content: "" },
          { path: "C:\\Windows\\system.kuza", content: "" },
        ],
        hooks: { setup: "nope" as unknown as () => void },
      }),
    );
    expect(report.valid).toBe(false);
    expect(report.errors.filter((issue) => issue.path.includes(".path"))).toHaveLength(3);
    expect(report.errors.map((issue) => issue.path)).toContain("hooks.setup");
  });

  it("принимает функцию files и предупреждает о testedWith вне диапазона", () => {
    const report = validateAdapter(
      validAdapter({
        package: { name: "acme-forms", range: "^1.0.0", testedWith: "2.0.0" },
        files: () => [{ path: "kuza/integrations/acme-forms/demo.kuza", content: "" }],
      }),
    );
    expect(report.valid).toBe(true);
    expect(report.warnings.map((issue) => issue.path)).toContain("package.testedWith");
  });

  it("defineAdapter бросает ошибку с деталями для невалидного объекта", () => {
    expect(() => defineAdapter({ ...validAdapter(), id: "" })).toThrow(/Invalid Kuza adapter/);
    expect(() => defineAdapter(null as unknown as KuzaAdapter)).toThrow(/Invalid Kuza adapter/);
  });

  it("перечисляет все честные уровни совместимости", () => {
    expect(COMPATIBILITY_LEVELS).toEqual([
      "native",
      "verified",
      "official-adapter",
      "partial",
      "experimental",
      "planned",
    ]);
  });

  it("проверяет типы метаданных и предупреждает о неизвестных хуках", () => {
    const report = validateAdapter({
      ...validAdapter(),
      description: 42,
      package: { name: "acme-forms", optional: "yes" },
      compatibility: { level: "verified", kuza: "^0.5.0", browser: "yes", notes: "note" },
      runtime: { setup: 42 },
      hooks: { setup: () => {}, teardown: () => {} },
    });
    expect(report.valid).toBe(false);
    const paths = report.errors.map((issue) => issue.path);
    expect(paths).toEqual(
      expect.arrayContaining(["description", "package.optional", "compatibility.browser", "compatibility.notes", "runtime.setup"]),
    );
    expect(report.warnings.map((issue) => issue.path)).toContain("hooks.teardown");
  });
});

describe("adapter SDK: проверка совместимости и контекст", () => {
  it("подтверждает совместимость с подходящими версиями и возможностями", () => {
    const report = checkAdapterCompatibility(defineAdapter(validAdapter()), {
      kuzaVersion: "0.5.8",
      nodeVersion: "22.11.0",
    });
    expect(report.compatible).toBe(true);
    expect(report.issues).toEqual([]);
    expect(report.runtime.node).toBe(true);
  });

  it("сообщает о несовместимой версии Kuza, Node и отсутствующей возможности", () => {
    const adapter = defineAdapter(
      validAdapter({
        compatibility: {
          level: "partial",
          kuza: "^0.6.0",
          node: ">=22",
          runtimeFeatures: ["dom"],
        },
      }),
    );
    const report = checkAdapterCompatibility(adapter, {
      kuzaVersion: "0.5.8",
      nodeVersion: "20.10.0",
    });
    expect(report.compatible).toBe(false);
    expect(report.issues.map((issue) => issue.path)).toEqual(
      expect.arrayContaining(["compatibility.kuza", "compatibility.node", "compatibility.runtimeFeatures"]),
    );
  });

  it("браузерный адаптер вне браузера получает предупреждение, а не ошибку", () => {
    const adapter = defineAdapter(
      validAdapter({ compatibility: { level: "native", kuza: "^0.5.0", browser: true } }),
    );
    const report = checkAdapterCompatibility(adapter, {
      kuzaVersion: "0.5.8",
      nodeVersion: "22.0.0",
      runtime: { browser: false },
    });
    expect(report.compatible).toBe(true);
    expect(report.issues).toEqual([
      expect.objectContaining({ path: "compatibility.browser", severity: "warning" }),
    ]);
  });

  it("createAdapterContext заполняет проект, версию Kuza и рантайм", () => {
    const context = createAdapterContext("D:/demo", { kuzaVersion: "0.5.8", nodeVersion: "22.1.0" });
    expect(context.projectDir).toBe("D:/demo");
    expect(context.kuzaVersion).toBe("0.5.8");
    expect(context.nodeVersion).toBe("22.1.0");
    expect(context.runtime.node).toBe(true);
  });
});
