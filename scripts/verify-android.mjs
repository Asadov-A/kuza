import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "kuza-android-"));
const cli = resolve("packages/cli/dist/index.js");
try {
  const scaffold = spawnSync(process.execPath, [cli, "new", dir, "--target", "mobile"], { stdio: "inherit" });
  if (scaffold.status !== 0) throw new Error("Mobile scaffold failed");
  const manifest = join(dir, "package.json");
  const pkg = JSON.parse(readFileSync(manifest, "utf8"));
  // Use the local compiler without fetching the unpublished release.
  delete pkg.dependencies["kuza-lang"];
  pkg.scripts.build = `node "${cli.replaceAll("\\", "/")}" build`;
  writeFileSync(manifest, JSON.stringify(pkg));
  for (const action of ["init", "sync"]) {
    const result = spawnSync(process.execPath, [cli, "android", action], { cwd: dir, stdio: "inherit" });
    if (result.status !== 0) throw new Error("Android " + action + " failed");
  }
  if (!existsSync(join(dir, "android/app/src/main/assets/public/index.html"))) throw new Error("Android web assets missing");
  if (process.env.KUZA_VERIFY_APK === "1") {
    const apk = spawnSync(process.execPath, [cli, "android", "build"], { cwd: dir, stdio: "inherit" });
    if (apk.status !== 0 || !existsSync(join(dir, "android/app/build/outputs/apk/debug/app-debug.apk"))) {
      throw new Error("APK build failed. Check the Android SDK and JDK installation.");
    }
  }
  console.log("Capacitor Android project and sync passed. APK assembly requires an Android SDK.");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
