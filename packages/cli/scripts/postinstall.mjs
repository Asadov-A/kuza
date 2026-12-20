/**
 * postinstall для kuza-lang.
 *
 * npm вызывает его из папки самого пакета, поэтому реальный каталог проекта
 * берём из INIT_CWD. Решение принимает detect/install из dist:
 *   - пустой каталог (или только .git/README) → стандартный опыт Kuza;
 *   - существующий проект/React/Vue/Python/... → ничего лишнего не создаём;
 *   - существующий Kuza-проект → не перезаписываем;
 *   - корень monorepo → пропускаем и подсказываем выбрать пакет.
 * Отключить: KUZA_NO_POSTINSTALL=1. Режим: KUZA_INSTALL_MODE=minimal|standard|full|script.
 */

import { resolve } from "node:path";

if (process.env.npm_config_global === "true") process.exit(0);
if (/^(1|true|yes)$/i.test(process.env.KUZA_NO_POSTINSTALL || "")) process.exit(0);

const cwd = process.env.INIT_CWD ? resolve(process.env.INIT_CWD) : process.cwd();

try {
  const { installProject, formatInstallReport } = await import(
    new URL("../dist/scaffold.js", import.meta.url)
  );
  const mode = process.env.KUZA_INSTALL_MODE || "standard";
  const integrations = (process.env.KUZA_INTEGRATIONS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const report = installProject(cwd, {
    mode,
    integrations,
    allowRoot: false,
  });

  if (!report.ok) {
    console.log("\nKuza: " + (report.message || "automatic setup skipped"));
    console.log("Kuza: run `kuza init` inside a project folder when you are ready.\n");
    process.exit(0);
  }

  if (report.detection.kind === "existing") {
    const stack = [...report.detection.frameworks, ...report.detection.languages].join(", ");
    console.log(
      "\nKuza: existing project detected" +
        (stack ? " (" + stack + ")" : "") +
        " — no landing page or docs scaffolded.",
    );
    console.log("Kuza: next: `npx kuza check` or `npx kuza integrate <id>` (list: `kuza integrations`).\n");
    process.exit(0);
  }

  if (report.detection.kind === "kuza") {
    console.log("\nKuza: existing Kuza project detected — no files were changed.\n");
    process.exit(0);
  }

  if (report.created.length === 0 && report.updated.length === 0 && report.overwritten.length === 0) {
    process.exit(0);
  }

  if (report.detection.kind === "empty" && report.mode === "standard") {
    console.log("\nKuza: created " + report.created.join(", "));
    console.log("Kuza: run `npm run dev` → http://localhost:5173\n");
    process.exit(0);
  }

  console.log("\n" + formatInstallReport(report) + "\n");
} catch {
  // postinstall никогда не должен ломать установку пакета.
}
