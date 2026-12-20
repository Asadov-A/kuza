import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { request } from "node:http";
import { createServer } from "node:net";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { compileCheck, executeAction, isBlockedFetchAddress } from "../dist/agent-tools.js";

const CLI = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const tempDirs: string[] = [];
const children: ChildProcess[] = [];

function tempProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "kuza-stabilization-"));
  tempDirs.push(dir);
  return dir;
}

function runCli(cwd: string, args: string[]) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    timeout: 20_000,
    env: { ...process.env, NO_COLOR: "1" },
  });
}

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

function rawGet(port: number, path: string): Promise<{ status: number; body: string }> {
  return new Promise((resolveRequest, reject) => {
    const req = request({ host: "127.0.0.1", port, path, method: "GET" }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => resolveRequest({ status: res.statusCode ?? 0, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

async function waitForServer(port: number, logs: () => string, path = "/"): Promise<void> {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      const res = await rawGet(port, path);
      if (res.status > 0) return;
    } catch {
      /* ещё не поднялся */
    }
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error(`Server did not start on port ${port}:\n${logs()}`);
}

function startServer(cwd: string, args: string[]): { child: ChildProcess; logs: () => string } {
  let output = "";
  const child = spawn(process.execPath, [CLI, ...args], {
    cwd,
    env: { ...process.env, NO_COLOR: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout?.on("data", (chunk) => (output += String(chunk)));
  child.stderr?.on("data", (chunk) => (output += String(chunk)));
  children.push(child);
  return { child, logs: () => output };
}

async function stopChild(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.killed) return;
  await new Promise<void>((done) => {
    const timer = setTimeout(done, 1500);
    child.once("exit", () => {
      clearTimeout(timer);
      done();
    });
    child.kill();
  });
}

afterEach(async () => {
  for (const child of children.splice(0)) await stopChild(child);
  for (const dir of tempDirs.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* Windows может держать файл недолго после kill */
    }
  }
});

describe("dev server: границы файлов, экранирование и live reload", () => {
  it("отдаёт только public/ и экранирует </script> в странице", async () => {
    const dir = tempProject();
    writeFileSync(
      join(dir, "main.kuza"),
      'log >> "</script><script>alert(1)</script>";',
    );
    writeFileSync(join(dir, ".env"), "KUZA_AI_KEY=super-secret");
    writeFileSync(join(dir, "kuza.config.js"), "export default {};\n");
    writeFileSync(join(dir, "notes.txt"), "root-only");
    mkdirSync(join(dir, "public"));
    writeFileSync(join(dir, "public", "app.txt"), "public-ok");
    let hasSymlink = false;
    try {
      symlinkSync(join(dir, ".env"), join(dir, "public", "leak.txt"), "file");
      hasSymlink = true;
    } catch {
      /* symlink может требовать прав на Windows */
    }

    const port = await freePort();
    const { logs } = startServer(dir, ["start", `--port=${port}`]);
    await waitForServer(port, logs);

    const page = await rawGet(port, "/");
    expect(page.status).toBe(200);
    expect(page.body).toContain("__KUZA__");
    expect(page.body).toContain("<\\/script><script>alert(1)");
    expect(page.body).not.toContain("</script><script>alert(1)");

    const asset = await rawGet(port, "/app.txt");
    expect(asset.status).toBe(200);
    expect(asset.body).toBe("public-ok");

    const denied = [
      "/main.kuza",
      "/.env",
      "/kuza.config.js",
      "/notes.txt",
      "/../main.kuza",
      "/%2e%2e/main.kuza",
      "/..%2fmain.kuza",
      "/..%5cmain.kuza",
      "/public/../.env",
      "/public/%2e%2e/.env",
    ];
    if (hasSymlink) denied.push("/leak.txt");
    for (const path of denied) {
      const res = await rawGet(port, path);
      expect(res.status, path).toBe(404);
      expect(res.body, path).not.toContain("super-secret");
      expect(res.body, path).not.toContain("root-only");
    }

    const malformed = await rawGet(port, "/%E0%A4%A");
    expect(malformed.status).toBe(400);

    const before = JSON.parse((await rawGet(port, "/__kuza/reload")).body) as { mtime: number };
    const future = new Date(Date.now() + 60_000);
    utimesSync(join(dir, "public", "app.txt"), future, future);
    const after = JSON.parse((await rawGet(port, "/__kuza/reload")).body) as { mtime: number };
    expect(after.mtime).toBeGreaterThan(before.mtime);

    writeFileSync(join(dir, "main.kuza"), "log >> ;");
    const broken = await rawGet(port, "/");
    expect(broken.status).toBe(500);
    expect(broken.body).not.toContain("super-secret");
  });
});

describe("build и check", () => {
  it("build очищает dist перед сборкой и копирует public/", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "main.kuza"), 'log >> "built";');
    mkdirSync(join(dir, "public"));
    writeFileSync(join(dir, "public", "asset.txt"), "asset");
    mkdirSync(join(dir, "dist"));
    writeFileSync(join(dir, "dist", "stale.txt"), "old");

    const res = runCli(dir, ["build"]);
    expect(res.status, res.stdout + res.stderr).toBe(0);
    expect(existsSync(join(dir, "dist", "index.html"))).toBe(true);
    expect(existsSync(join(dir, "dist", "asset.txt"))).toBe(true);
    expect(existsSync(join(dir, "dist", "stale.txt"))).toBe(false);
    expect(readFileSync(join(dir, "dist", "index.html"), "utf8")).toContain("__KUZA__");
  });

  it("check пропускает node_modules, dist и скрытые каталоги", () => {
    const dir = tempProject();
    writeFileSync(join(dir, "main.kuza"), 'log >> "ok";');
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src", "good.kuza"), 'log >> "good";');
    for (const folder of [join(dir, "node_modules", "pkg"), join(dir, "dist"), join(dir, ".hidden")]) {
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, "bad.kuza"), "log >> ;");
    }

    const ok = runCli(dir, ["check"]);
    const okOutput = ok.stdout + ok.stderr;
    expect(ok.status, okOutput).toBe(0);
    expect(okOutput).toContain("Everything compiles");
    expect(okOutput).not.toContain("bad.kuza");

    writeFileSync(join(dir, "src", "broken.kuza"), "log >> ;");
    const bad = runCli(dir, ["check"]);
    const badOutput = bad.stdout + bad.stderr;
    expect(bad.status).toBe(1);
    expect(badOutput).toContain("broken.kuza");
  });
});

describe("compileCheck", () => {
  it("разрешает вложенные локальные use и применяет onCompile из kuza.config.js", async () => {
    const dir = tempProject();
    writeFileSync(
      join(dir, "main.kuza"),
      'use "./lib/helpers.kuza";\nlog >> greet<"kuza">;',
    );
    mkdirSync(join(dir, "lib"));
    writeFileSync(
      join(dir, "lib", "helpers.kuza"),
      'use "./nested.kuza";\nfunc greet<name> >> [\n  return label<name>;\n];',
    );
    writeFileSync(
      join(dir, "lib", "nested.kuza"),
      'func label<value> >> [\n  return "hi " + value;\n];',
    );

    const ok = await compileCheck(dir);
    expect(ok.startsWith("OK"), ok).toBe(true);

    writeFileSync(
      join(dir, "lib", "nested.kuza"),
      "func label<value> >> [\n  return value;\n",
    );
    const broken = await compileCheck(dir);
    expect(broken.startsWith("OK")).toBe(false);
    expect(broken).toContain("main.kuza");

    writeFileSync(
      join(dir, "lib", "nested.kuza"),
      'func label<value> >> [\n  return "hi " + value;\n];',
    );
    writeFileSync(
      join(dir, "main.kuza"),
      "log >> ;",
    );
    writeFileSync(
      join(dir, "kuza.config.js"),
      `export default {
  plugins: [
    {
      name: "fix-source",
      setup(api) {
        api.onCompile(({ source }) => source.replace("log >> ;", 'log >> "fixed";'));
      },
    },
  ],
};
`,
    );
    const hooked = await compileCheck(dir);
    expect(hooked.startsWith("OK"), hooked).toBe(true);
  });

  it("возвращает сообщение без .kuza файлов", async () => {
    expect(await compileCheck(tempProject())).toBe("No .kuza files found.");
  });
});

describe("fetch: защита от SSRF", () => {
  it("классифицирует loopback/private/link-local/reserved адреса", () => {
    const blocked = [
      "0.0.0.0",
      "10.0.0.1",
      "100.64.0.1",
      "127.0.0.1",
      "169.254.169.254",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.1",
      "198.18.0.1",
      "224.0.0.1",
      "::",
      "::1",
      "fc00::1",
      "fd12:3456::1",
      "fe80::1",
      "ff02::1",
      "::ffff:127.0.0.1",
      "::ffff:10.0.0.1",
      "::ffff:192.168.1.1",
    ];
    for (const address of blocked) {
      expect(isBlockedFetchAddress(address), address).toBe(true);
    }

    const allowed = [
      "1.1.1.1",
      "8.8.8.8",
      "93.184.216.34",
      "100.128.0.1",
      "172.32.0.1",
      "2001:4860:4860::8888",
      "2606:4700:4700::1111",
      "::ffff:8.8.8.8",
    ];
    for (const address of allowed) {
      expect(isBlockedFetchAddress(address), address).toBe(false);
    }
  });

  it("отклоняет локальные адреса и не-http схемы до запроса", async () => {
    const ctx = { root: tempProject(), yes: true };
    expect(await executeAction({ action: "fetch", url: "http://127.0.0.1:9/" }, ctx)).toContain(
      "blocked",
    );
    expect(await executeAction({ action: "fetch", url: "http://[::1]:9/" }, ctx)).toMatch(
      /blocked|not allowed/,
    );
    expect(await executeAction({ action: "fetch", url: "http://localhost/" }, ctx)).toContain(
      "not allowed",
    );
    expect(await executeAction({ action: "fetch", url: "file:///etc/passwd" }, ctx)).toContain(
      "only http(s)",
    );
  });
});

describe("serve: изоляция запросов и ошибок", () => {
  it("параллельные запросы сохраняют свой контекст, ошибки не раскрывают детали", async () => {
    const dir = tempProject();
    const port = await freePort();
    writeFileSync(
      join(dir, "server.kuza"),
      `func echo<> >> [
  :id = param >> "id";
  :q = query >> "q";
  respond >> <{ id: id, q: q }, 200>;
];
func post<> >> [
  :data = requestBody;
  respond >> <{ got: data }, 200>;
];
func boom<> >> [
  throw >> "secret-internal-detail";
];
func ok<> >> [
  respond >> <{ ok: true }, 200>;
];
route >> <"GET", "/echo/:id", echo>;
route >> <"POST", "/echo/:id", post>;
route >> <"GET", "/boom", boom>;
route >> <"GET", "/ok", ok>;
listen >> ${port};
`,
    );

    const { logs } = startServer(dir, ["serve", "server.kuza"]);
    await waitForServer(port, logs, "/ok");
    const base = `http://127.0.0.1:${port}`;

    const echoed = await fetch(`${base}/echo/hello%20world?q=a%20b`);
    expect(echoed.status).toBe(200);
    expect(await echoed.json()).toEqual({ id: "hello world", q: "a b" });

    const malformed = await rawGet(port, "/echo/%E0%A4%A");
    expect(malformed.status).toBe(200);
    expect(JSON.parse(malformed.body)).toEqual({ id: "%E0%A4%A", q: "" });

    const posted = await fetch(`${base}/echo/x`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nested: [1, 2] }),
    });
    expect(posted.status).toBe(200);
    expect(await posted.json()).toEqual({ got: { nested: [1, 2] } });

    const plain = await fetch(`${base}/echo/x`, { method: "POST", body: "plain text" });
    expect(plain.status).toBe(200);
    expect(await plain.json()).toEqual({ got: "plain text" });

    const tooLarge = await fetch(`${base}/echo/big`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: "x".repeat(1024 * 1024 + 1024) }),
    });
    expect(tooLarge.status).toBe(413);
    await tooLarge.text();

    // Сервер продолжает обслуживать запросы после 413.
    const afterLarge = await fetch(`${base}/ok`);
    expect(afterLarge.status).toBe(200);
    expect(await afterLarge.json()).toEqual({ ok: true });

    const failed = await fetch(`${base}/boom`);
    expect(failed.status).toBe(500);
    const failedText = await failed.text();
    expect(failedText).not.toContain("secret-internal-detail");
    let captured = logs();
    for (let attempt = 0; attempt < 20 && !captured.includes("secret-internal-detail"); attempt++) {
      await new Promise((done) => setTimeout(done, 50));
      captured = logs();
    }
    expect(captured).toContain("secret-internal-detail");

    const missing = await fetch(`${base}/nope`);
    expect(missing.status).toBe(404);
  }, 20_000);
});
