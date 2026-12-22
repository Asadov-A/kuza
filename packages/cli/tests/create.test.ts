import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { compile } from "kuza-core";

const creator = fileURLToPath(new URL("../../create-kuza/index.js", import.meta.url));
const dirs: string[] = [];
function project() {
  const dir = mkdtempSync(join(tmpdir(), "create-kuza-"));
  dirs.push(dir);
  return dir;
}
function create(dir: string, ...args: string[]) {
  const result = spawnSync(process.execPath, [creator, "--yes", "--no-install", ...args], {
    cwd: dir, encoding: "utf8", timeout: 30000,
  });
  expect(result.status, result.stdout + result.stderr).toBe(0);
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
describe("create-kuza", () => {
  it("creates a frontend with local documentation by default", () => {
    const dir = project();
    create(dir);
    for (const file of ["index.html", "main.kuza", "public/docs.html", "package.json"]) {
      expect(existsSync(join(dir, file)), file).toBe(true);
    }
    const source = readFileSync(join(dir, "main.kuza"), "utf8");
    expect(compile(source).errors).toEqual([]);
    expect(existsSync(join(dir, "public/kuza/index.html"))).toBe(false);
    const build = spawnSync(process.execPath, [fileURLToPath(new URL("../dist/index.js", import.meta.url)), "build"], {
      cwd: dir, encoding: "utf8", timeout: 30000,
    });
    expect(build.status, build.stdout + build.stderr).toBe(0);
    expect(existsSync(join(dir, "dist/index.html"))).toBe(true);
    for (const file of ["server.kuza", "public/manifest.webmanifest", "AGENTS.md"]) {
      expect(existsSync(join(dir, file)), file).toBe(false);
    }
  });
  it("preserves an existing application", () => {
    const dir = project();
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "existing", dependencies: { react: "^19" } }));
    writeFileSync(join(dir, "index.html"), "existing");
    create(dir);
    expect(readFileSync(join(dir, "index.html"), "utf8")).toBe("existing");
    expect(existsSync(join(dir, "main.kuza"))).toBe(false);
    expect(JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).dependencies).toMatchObject({ react: "^19", "kuza-lang": expect.any(String) });
  });
  it("can opt into mobile web and a server", () => {
    const dir = project();
    create(dir, "--mobile", "--backend");
    expect(existsSync(join(dir, "public/manifest.webmanifest"))).toBe(true);
    expect(existsSync(join(dir, "server.kuza"))).toBe(true);
  });
  it("supports dependency-only setup", () => {
    const dir = project();
    create(dir, "--no-starter");
    expect(existsSync(join(dir, "package.json"))).toBe(true);
    expect(existsSync(join(dir, "index.html"))).toBe(false);
  });
});
