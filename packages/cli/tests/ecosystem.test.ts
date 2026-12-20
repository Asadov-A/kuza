import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const CLI = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const EXAMPLE = join(ROOT, "examples", "monorepo-shared-contract");
const children: ChildProcess[] = [];

function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port = typeof address === "object" && address ? address.port : 0;
      probe.close(() => resolvePort(port));
    });
  });
}

function runCli(cwd: string, args: string[], env: NodeJS.ProcessEnv = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    timeout: 60_000,
    env: { ...process.env, NO_COLOR: "1", ...env },
  });
}

async function waitForServer(port: number, logs: () => string): Promise<void> {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/price/1900`);
      if (response.status < 500) return;
    } catch {
      /* сервер ещё стартует */
    }
    await new Promise((done) => setTimeout(done, 150));
  }
  throw new Error(`Kuza server did not start on ${port}\n${logs()}`);
}

async function stopChild(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.killed) return;
  child.kill();
  await new Promise<void>((done) => {
    const timer = setTimeout(done, 2000);
    child.once("exit", () => {
      clearTimeout(timer);
      done();
    });
  });
}

describe("экосистема: monorepo с общим контрактом", () => {
  it("Kuza-бэкенд, React SSR, Vue SSR и mobile-клиент используют один контракт", async () => {
    const built = runCli(EXAMPLE, ["build", "packages/contracts/src/pricing.kuza", "--lib"]);
    expect(built.status, built.stderr || built.stdout).toBe(0);
    const contract = join(EXAMPLE, "packages", "contracts", "src", "pricing.js");
    expect(existsSync(contract)).toBe(true);

    const port = await freePort();
    let logs = "";
    const server = spawn(process.execPath, [CLI, "serve", "apps/api/server.kuza"], {
      cwd: EXAMPLE,
      env: { ...process.env, PORT: String(port), NO_COLOR: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    children.push(server);
    server.stdout?.on("data", (chunk) => (logs += String(chunk)));
    server.stderr?.on("data", (chunk) => (logs += String(chunk)));

    try {
      await waitForServer(port, () => logs);
      const base = `http://127.0.0.1:${port}`;

      const price = await fetch(`${base}/api/price/1900`);
      expect(price.status).toBe(200);
      expect(await price.json()).toEqual({ cents: 1900, label: "$19.00" });

      // Некорректные центы нормализуются контрактом, а не падают в 500.
      const invalid = await fetch(`${base}/api/price/abc`);
      expect(invalid.status).toBe(200);
      expect(await invalid.json()).toEqual({ cents: 0, label: "$0.00" });

      const env = { API_URL: base, NO_COLOR: "1" };
      const react = spawnSync(process.execPath, ["apps/web-react/render.mjs"], {
        cwd: EXAMPLE,
        encoding: "utf8",
        env: { ...process.env, ...env },
      });
      expect(react.status, react.stderr).toBe(0);
      expect(react.stdout).toContain('<span class="price">React: $19.00</span>');
      expect(react.stdout).toContain("api: $19.00");

      const vue = spawnSync(process.execPath, ["apps/web-vue/render.mjs"], {
        cwd: EXAMPLE,
        encoding: "utf8",
        env: { ...process.env, ...env },
      });
      expect(vue.status, vue.stderr).toBe(0);
      expect(vue.stdout).toContain('<span class="price">Vue: $19.00</span>');
      expect(vue.stdout).toContain("api: $19.00");

      const mobile = spawnSync(process.execPath, ["apps/mobile/client.mjs"], {
        cwd: EXAMPLE,
        encoding: "utf8",
        env: { ...process.env, ...env },
      });
      expect(mobile.status, mobile.stderr).toBe(0);
      expect(JSON.parse(mobile.stdout.trim())).toEqual({ local: "$19.00", remote: "$19.00", cents: 1900 });
    } finally {
      await stopChild(server);
      if (existsSync(contract)) rmSync(contract, { force: true });
    }

    const manifest = JSON.parse(readFileSync(join(EXAMPLE, "package.json"), "utf8")) as {
      workspaces: string[];
    };
    expect(manifest.workspaces).toContain("apps/*");
    expect(manifest.workspaces).toContain("packages/*");
  }, 90_000);
});
