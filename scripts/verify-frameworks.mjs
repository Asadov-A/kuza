import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { compile } from "kuza-core";

// Keep fixtures under the repository so they resolve the installed frameworks.
const root = mkdtempSync(join(process.cwd(), ".kuza-framework-check-"));
const put = (path, content) => {
  const full = join(root, path);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, content);
};
const result = compile('func double<n> >> [ return n * 2; ]', { mode: "module" });
if (!result.ok) throw new Error(JSON.stringify(result.errors));
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
try {
  put("package.json", '{"private":true,"type":"module"}');
  put("logic.mjs", result.code);
  put("next.config.mjs", "export default { experimental: { cpus: 1 } };");
  put("app/layout.js", 'export default function Layout({children}) { return <html><body>{children}</body></html>; }');
  put("app/page.js", 'import { double } from "../logic.mjs"; export default function Page() { return <main>Kuza result: {double(21)}</main>; }');
  const nextBin = join(process.cwd(), "node_modules/next/dist/bin/next");
  const build = spawnSync(process.execPath, [nextBin, "build"], { cwd: root, env, encoding: "utf8", timeout: 180000 });
  if (build.status !== 0) throw new Error("Next build failed\n" + build.stdout + build.stderr);
  console.log("Next.js production build passed.");
  put("nest.mjs", `
import "reflect-metadata";
import { Controller, Get, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { double } from "./logic.mjs";
class AppController { result() { return { value: double(21) }; } }
Controller()(AppController);
Get()(AppController.prototype, "result", Object.getOwnPropertyDescriptor(AppController.prototype, "result"));
class AppModule {}
Module({ controllers: [AppController] })(AppModule);
const app = await NestFactory.create(AppModule, { logger: false });
await app.listen(0, "127.0.0.1");
console.log(app.getHttpServer().address().port);
process.stdin.resume();
process.stdin.on("end", () => app.close());
`);
  const child = spawn(process.execPath, [join(root, "nest.mjs")], { cwd: root, stdio: ["pipe", "pipe", "pipe"] });
  try {
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Nest startup timed out")), 15000);
      child.stdout.once("data", (data) => { clearTimeout(timer); resolve(Number(String(data).trim())); });
      child.once("error", reject);
      child.once("exit", (code) => { clearTimeout(timer); reject(new Error("Nest exited: " + code)); });
      child.stderr.on("data", (data) => process.stderr.write(data));
    });
    const response = await fetch("http://127.0.0.1:" + port);
    if (!response.ok || (await response.json()).value !== 42) throw new Error("Unexpected Nest response");
    console.log("NestJS HTTP response passed.");
  } finally {
    child.stdin.end();
    await new Promise((resolve) => child.once("exit", resolve));
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
