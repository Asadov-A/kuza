/**
 * Бенчмарки Kuza.
 *
 * Методология:
 *  - у каждой метрики есть прогрев (warm-up), затем N повторов;
 *  - печатается медиана, минимум и максимум, чтобы шум не выдавался за результат;
 *  - время компиляции, разрешения импортов и выполнения измеряется в одном
 *    процессе через performance.now(); загрузка ESM-пакета измеряется в
 *    отдельном дочернем процессе, потому что import кэшируется;
 *  - стартап kuza-core измеряется как разница между холодным импортом в
 *    дочернем процессе и базовым запуском Node без импорта;
 *  - память измеряется в дочернем процессе с --expose-gc: до/после загрузки
 *    пакетов с принудительным gc, чтобы heap был воспроизводимым.
 *
 * Запуск: node scripts/benchmarks.mjs (или npm run bench).
 */

import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { cpus } from "node:os";
import process from "node:process";
import { performance } from "node:perf_hooks";

const ITERATIONS = 200;
const RESOLVE_ITERATIONS = 2000;

const sampleSource = [
  "func load<x> >> [",
  "  wait >> 5;",
  "  return x * 2;",
  "];",
  ":value = await load<21>;",
  'log >> "value=" + value;',
].join("\n");

const packages = ["lodash", "semver", "zod", "yaml"];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function report(label, samples, unit = "ms") {
  const value = median(samples);
  const min = Math.min(...samples);
  const max = Math.max(...samples);
  console.log(
    `${label.padEnd(38)} median ${value.toFixed(3)} ${unit}  (min ${min.toFixed(3)}, max ${max.toFixed(3)}, n=${samples.length})`,
  );
  return value;
}

async function measureAsync(label, fn, iterations = ITERATIONS, unit = "ms") {
  for (let index = 0; index < 5; index++) await fn(); // прогрев
  const samples = [];
  for (let index = 0; index < iterations; index++) {
    const start = performance.now();
    await fn();
    samples.push(performance.now() - start);
  }
  return report(label, samples, unit);
}

function measureSync(label, fn, iterations = ITERATIONS, unit = "ms") {
  for (let index = 0; index < 5; index++) fn();
  const samples = [];
  for (let index = 0; index < iterations; index++) {
    const start = performance.now();
    fn();
    samples.push(performance.now() - start);
  }
  return report(label, samples, unit);
}

function loadManifest(name) {
  return JSON.parse(readFileSync(new URL(`../node_modules/${name}/package.json`, import.meta.url), "utf8"));
}

/** Медиана времени запуска дочернего Node с заданным кодом (ms). */
function childStartup(code, runs = 5) {
  const samples = [];
  for (let index = 0; index < runs; index++) {
    const start = performance.now();
    const result = spawnSync(process.execPath, ["-e", code], { encoding: "utf8" });
    const elapsed = performance.now() - start;
    if (result.status !== 0) throw new Error(`child failed: ${result.stderr}`);
    samples.push(elapsed);
  }
  return median(samples);
}

async function main() {
  const cpu = cpus()[0]?.model ?? "unknown CPU";
  console.log("Kuza benchmarks");
  console.log(`  node      ${process.version} (${process.platform}/${process.arch})`);
  console.log(`  cpu       ${cpu}`);
  console.log(`  iterations ${ITERATIONS} (resolve ${RESOLVE_ITERATIONS}), warm-up 5`);
  console.log("");

  const { compile, run, parsePackageSpecifier, resolvePackageEntry } = await import("kuza-core");

  // 1. Компиляция .kuza → JS (парсер + codegen, без выполнения).
  await measureAsync("compile .kuza -> JS", async () => compile(sampleSource));

  // 2. Разрешение package.json: parse specifier + exports/types.
  for (const name of packages) {
    const manifest = loadManifest(name);
    measureSync(
      `resolve ${name}`,
      () => {
        const specifier = parsePackageSpecifier(name);
        if (!specifier) throw new Error(`parsePackageSpecifier failed for ${name}`);
        if (!resolvePackageEntry(manifest, specifier.subpath)) {
          throw new Error(`resolvePackageEntry failed for ${name}`);
        }
      },
      RESOLVE_ITERATIONS,
    );
  }

  // 3. Выполнение Kuza с реальным ожиданием (async func + wait).
  await measureAsync("run async .kuza (wait 5ms)", async () => {
    const result = await run(sampleSource);
    if (!result.ok && result.error) throw new Error(result.error.message);
  }, 20);

  // 4. Холодная загрузка ESM-пакета: import кэшируется, поэтому в процессе
  //    можно измерить только один раз, а честно — в дочернем процессе.
  const semverCold = childStartup('import("semver").then(() => {})');
  const nodeBaseline = childStartup("0");
  console.log(
    `${"cold import semver".padEnd(38)} ${(semverCold - nodeBaseline).toFixed(3)} ms  (child ${semverCold.toFixed(3)} - node ${nodeBaseline.toFixed(3)})`,
  );

  // 5. Память: дочерний процесс с --expose-gc, heap after gc.
  const memorySamples = [];
  for (let index = 0; index < 3; index++) {
    const probe = spawnSync(
      process.execPath,
      [
        "--expose-gc",
        "-e",
        [
          "import('lodash').then(async () => {",
          "  await import('zod');",
          "  global.gc();",
          "  const used = process.memoryUsage().heapUsed;",
          "  console.log(used);",
          "});",
        ].join("\n"),
      ],
      { encoding: "utf8" },
    );
    if (probe.status !== 0) throw new Error(probe.stderr);
    memorySamples.push(Number(probe.stdout.trim()));
  }
  const baselineProbe = spawnSync(
    process.execPath,
    ["--expose-gc", "-e", "global.gc(); console.log(process.memoryUsage().heapUsed);"],
    { encoding: "utf8" },
  );
  const baselineMemory = Number(baselineProbe.stdout.trim());
  const memoryDelta = (median(memorySamples) - baselineMemory) / 1024 / 1024;
  console.log(`${"heap after lodash+zod (gc)".padEnd(38)} ${memoryDelta.toFixed(2)} MB  (n=3, baseline ${(baselineMemory / 1024 / 1024).toFixed(2)} MB)`);

  // 6. Стартап фреймворка отдельно от компиляции: импорт kuza-core минус Node.
  const kuzaStartup = childStartup('import("kuza-core").then(() => {})');
  console.log(
    `${"kuza-core cold import".padEnd(38)} ${(kuzaStartup - nodeBaseline).toFixed(3)} ms  (child ${kuzaStartup.toFixed(3)} - node ${nodeBaseline.toFixed(3)})`,
  );

  console.log("");
  console.log("done");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
