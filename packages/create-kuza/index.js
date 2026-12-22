#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { detectProject } from "kuza-lang/detect";

const require = createRequire(import.meta.url);
const args = process.argv.slice(2).filter((arg) => arg !== "--");
const flags = new Set(args.filter((arg) => arg.startsWith("-")));
const folders = args.filter((arg) => !arg.startsWith("-"));
const allowed = new Set(["--yes", "-y", "--no-install", "--no-starter", "--backend", "--mobile", "--help", "-h"]);
if ([...flags].some((flag) => !allowed.has(flag)) || folders.length > 1) {
  console.error("Usage: create-kuza [folder] [--yes] [--no-install] [--no-starter] [--backend] [--mobile]");
  process.exit(1);
}
if (flags.has("--help") || flags.has("-h")) {
  console.log("Usage: npm create kuza@latest -- [folder] [--yes] [--no-install] [--no-starter] [--backend] [--mobile]\nDefaults to the current folder. Existing projects receive only the Kuza dependency.");
  process.exit(0);
}
const dir = resolve(folders[0] || ".");
const project = detectProject(dir);
const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY && !flags.has("--yes") && !flags.has("-y"));
let starter = !flags.has("--no-starter");
let backend = flags.has("--backend");
let mobile = flags.has("--mobile");
if (project.kind === "empty" && interactive) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const ask = async (question, fallback) => {
      const answer = (await rl.question(question)).trim().toLowerCase();
      return answer ? answer === "y" || answer === "yes" : fallback;
    };
    starter = await ask("Create the starter website? [Y/n] ", starter);
    if (starter) {
      backend = await ask("Add a Node.js backend? [y/N] ", backend);
      mobile = await ask("Use an installable mobile web app starter? [y/N] ", mobile);
    }
  } finally { rl.close(); }
}
if (project.kind !== "empty" && (backend || mobile)) {
  console.error("Optional starters are only available in an empty folder. Use kuza new with an explicit target to add files.");
  process.exit(1);
}
const options = project.kind !== "empty" || !starter
  ? ["--mode", "minimal"]
  : mobile
    ? ["--target", "mobile", ...(backend ? ["--with", "server"] : [])]
    : ["--target", backend ? "fullstack" : "frontend"];
const result = spawnSync(process.execPath, [require.resolve("kuza-lang"), "new", dir, ...options], { stdio: "inherit" });
if (result.error || result.status !== 0) process.exit(result.status || 1);
if (!flags.has("--no-install")) {
  const npmCli = process.env.npm_execpath;
  const install = npmCli
    ? spawnSync(process.execPath, [npmCli, "install"], { cwd: dir, stdio: "inherit" })
    : spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", ["install"], { cwd: dir, stdio: "inherit", shell: process.platform === "win32" });
  if (install.error || install.status !== 0) process.exit(install.status || 1);
}
console.log(starter && project.kind === "empty" ? "Next: npm run dev" : "Kuza is ready. Run npx kuza help for commands.");
