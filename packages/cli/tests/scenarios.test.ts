import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));

const SCENARIOS = [
  "react-existing-project",
  "kuza-frontend-express-backend",
  "vue-frontend-kuza-backend",
  "mobile-app-kuza-backend",
  "shared-data-contracts",
];

describe("кросс-технологические сцены", () => {
  it("все сцены задокументированы", () => {
    for (const id of SCENARIOS) {
      const path = join(ROOT, "docs", "integrations", `${id}.md`);
      expect(existsSync(path), `${id}.md должен существовать`).toBe(true);
    }
  });

  it("каждая сцена описывает взаимодействие с Kuza", () => {
    for (const id of SCENARIOS) {
      const content = readFileSync(join(ROOT, "docs", "integrations", `${id}.md`), "utf8");
      expect(content, id).toContain("Kuza");
    }
  });

  it("README каталога ссылается на каждую сцену", () => {
    const readme = readFileSync(join(ROOT, "docs", "integrations", "README.md"), "utf8");
    for (const id of SCENARIOS) {
      expect(readme, id).toContain(`${id}.md`);
    }
  });

  it("каждая сцена имеет исполняемый путь (пример или реальный тест)", () => {
    const example = join(ROOT, "examples", "monorepo-shared-contract");
    for (const file of [
      "package.json",
      "packages/contracts/src/pricing.kuza",
      "apps/api/server.kuza",
      "apps/web-react/render.mjs",
      "apps/web-vue/render.mjs",
      "apps/mobile/client.mjs",
    ]) {
      expect(existsSync(join(example, file)), file).toBe(true);
    }
    const ecosystem = readFileSync(join(ROOT, "packages", "cli", "tests", "ecosystem.test.ts"), "utf8");
    expect(ecosystem).toContain("React SSR");
    expect(ecosystem).toContain("Vue SSR");
    expect(ecosystem).toContain("mobile-клиент");
    const integrations = readFileSync(join(ROOT, "packages", "cli", "tests", "integrations.test.ts"), "utf8");
    expect(integrations).toContain("реальные пакеты: express");
  });
});
