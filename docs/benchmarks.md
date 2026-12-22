# Kuza benchmarks

Tool: `scripts/benchmarks.mjs`, run with `npm run bench` (or
`node scripts/benchmarks.mjs`). These are measurements, not performance
promises: numbers depend on the machine, OS and Node.js version.

## Methodology

- **Warm-up.** Before measurements, each operation runs 5 times so the JIT and
  filesystem cache do not distort the first samples.
- **Repetitions and median.** N repetitions (200 by default; 2000 for
  resolve operations, 20 for async runs), then the median, min and max are
  printed. The median is more robust to outliers than the mean.
- **Direct measurements.** Compilation (`compile`), `package.json` resolution
  (`parsePackageSpecifier` + `resolvePackageEntry`) and execution (`run` with
  `wait`) are called through the public `kuza-core` API without wrappers.
- **ESM cache.** `import("pkg")` runs once per process, so cold import cost is
  measured in a child Node process with an empty Node run subtracted.
- **Startup separately.** Importing `kuza-core` in a child process minus an
  empty Node process gives the framework load cost, separate from compilation
  and execution.
- **Memory.** A child process with `--expose-gc`: load `lodash` + `zod`, force
  `gc()`, then read `heapUsed`. Three runs, median minus the empty-process
  baseline. Without `gc()` the numbers would include random garbage.
- **Honesty.** Numbers are not tuned by hand; if a metric is slow, it is
  reported as measured.

## Example result

Windows 11, Node.js 24.19.0, Intel Core i7-13620H (medians):

| Metric | Result |
| --- | --- |
| compile `.kuza` -> JS | ~0.15 ms |
| resolve `lodash`/`semver` | ~0.001 ms |
| resolve `zod`/`yaml` (exports) | ~0.004 ms |
| run async `.kuza` with `wait 5ms` | ~15.5 ms |
| cold import `semver` | ~93 ms |
| heap after `lodash` + `zod` (gc) | ~5.8 MB |
| cold import `kuza-core` | ~45 ms |

`run` with `wait 5ms` taking about 15 ms is expected: it includes several
sequential timers in the async function, not just compilation cost. These
numbers should not be reported as "Kuza is faster/slower than X" without an
identical scenario.

## What the benchmark does not cover

- Loading the browser bundle and rendering the DOM.
- Real network latency and databases.
- Server throughput under load.
