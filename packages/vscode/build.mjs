#!/usr/bin/env node
/**
 * Build the extension as a single file.
 *
 * esbuild bundles our code and kuza-core into dist/extension.js,
 * so the .vsix does not ship node_modules and works on its own.
 */

import { build, context } from "esbuild";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const watch = process.argv.includes("--watch");

const options = {
  entryPoints: [join(here, "src", "extension.ts")],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node18",
  external: ["vscode"],
  outfile: join(here, "dist", "extension.js"),
  sourcemap: false,
  minify: false,
  logLevel: "info",
};

mkdirSync(join(here, "dist"), { recursive: true });

if (watch) {
  const watcher = await context(options);
  await watcher.watch();
  console.log("esbuild: watching for changes (Ctrl+C to exit)");
} else {
  await build(options);
  console.log("esbuild: dist/extension.js ready");
}
