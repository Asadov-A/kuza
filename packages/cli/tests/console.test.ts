import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const cli = fileURLToPath(new URL("../dist/index.js", import.meta.url));
describe("interactive console", () => {
  it("shows AI and project actions in help", () => {
    const result = spawnSync(process.execPath, [cli, "repl"], {
      input: "/help\n/cli\n/exit\n", encoding: "utf8", timeout: 15000,
      env: { ...process.env, NO_COLOR: "1" },
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("/ai");
    expect(result.stdout).toContain("/agent");
    expect(result.stdout).toContain("/build");
    expect(result.stdout).toContain("/integrations");
  });
  it("documents Android packaging actions", () => {
    const result = spawnSync(process.execPath, [cli, "android", "--help"], { encoding: "utf8" });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("kuza android build");
  });
});
