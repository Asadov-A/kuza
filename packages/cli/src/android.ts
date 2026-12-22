import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** Android packaging uses Capacitor and the generated Gradle wrapper. */
export function androidCommand(action: string | undefined): void {
  if (!action || action === "--help" || action === "help") {
    console.log("kuza android init   Install Capacitor and create the Android project\nkuza android sync   Build web assets and sync Android\nkuza android build  Sync and assemble a debug APK");
    return;
  }
  if (!["init", "sync", "build"].includes(action)) {
    console.error("Unknown Android action. Use kuza android --help.");
    process.exitCode = 1;
    return;
  }
  const dir = process.cwd();
  const config = join(dir, "capacitor.config.json");
  const hasConfig = ["capacitor.config.json", "capacitor.config.ts", "capacitor.config.js"].some((file) => existsSync(join(dir, file)));
  const run = (command: string, args: string[], cwd = dir): boolean => {
    const result = spawnSync(command, args, { cwd, stdio: "inherit" });
    if (result.error || result.status !== 0) {
      console.error(result.error?.message ?? `Command failed: ${command}`);
      process.exitCode = result.status || 1;
      return false;
    }
    return true;
  };
  const npmCli = process.env.npm_execpath || join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
  const npm = (args: string[]) => existsSync(npmCli)
    ? run(process.execPath, [npmCli, ...args])
    : process.platform === "win32"
      ? run("cmd.exe", ["/d", "/c", "npm", ...args])
      : run("npm", args);
  if (action === "init") {
    if (!existsSync(join(dir, "package.json"))) {
      console.error("Run inside a Kuza project with package.json.");
      process.exitCode = 1;
      return;
    }
    if (!npm(["install", "@capacitor/core@7.6.11", "@capacitor/android@7.6.11"])) return;
    if (!npm(["install", "--save-dev", "@capacitor/cli@7.6.11"])) return;
    if (!hasConfig) {
      const name = dir.split(/[\\/]/).filter(Boolean).pop() || "app";
      const appId = "app.kuza." + (name.toLowerCase().replace(/[^a-z0-9]/g, "") || "app").replace(/^(?=\d)/, "app");
      writeFileSync(config, JSON.stringify({ appId, appName: name, webDir: "dist" }, null, 2) + "\n", { flag: "wx" });
    }
  } else if (!hasConfig || !existsSync(join(dir, "android"))) {
    console.error("Run kuza android init first.");
    process.exitCode = 1;
    return;
  }
  if (!npm(["run", "build"])) return;
  const cap = join(dir, "node_modules", "@capacitor", "cli", "bin", "capacitor");
  if (!existsSync(cap)) {
    console.error("Capacitor CLI is missing. Run kuza android init.");
    process.exitCode = 1;
    return;
  }
  if (!existsSync(join(dir, "android")) && !run(process.execPath, [cap, "add", "android"])) return;
  if (!run(process.execPath, [cap, "sync", "android"])) return;
  if (action === "build") {
    const android = join(dir, "android");
    const ok = process.platform === "win32"
      ? run("cmd.exe", ["/d", "/c", "gradlew.bat", "assembleDebug"], android)
      : run("./gradlew", ["assembleDebug"], android);
    if (ok) console.log("Debug APK: android/app/build/outputs/apk/debug/app-debug.apk");
  }
}
