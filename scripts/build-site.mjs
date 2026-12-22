#!/usr/bin/env node
/**
 * Builds the public Kuza website in site/ from the same catalogue and
 * project-planning logic the CLI uses:
 *
 *   site/data/integrations.js   real integration statuses (verified/candidate/planned)
 *   site/assets/project-plan.js browser bundle of packages/cli/src/project-plan.ts
 *   site/assets/installer-data.js templates + verified integration files for previews
 *   site/docs.html              generated English reference (same generator as `kuza docs`)
 *   site/favicon.svg            copy of the project favicon
 *
 * Run: npm run site        (build)
 *      npm run site:serve  (build + serve http://localhost:4173)
 */

import { createServer } from "node:http";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { siReact, siVuedotjs, siExpress, siZod, siNextdotjs, siNestjs, siTailwindcss, siFastify, siHono, siKoa, siAxios, siDotenv, siJsonwebtokens } from "simple-icons";
import { compile, COMMANDS as CORE_COMMANDS, VERSION as CORE_VERSION } from "kuza-core";
import { allIntegrations, verifiedIntegrations, integrationSummary, integrationFiles } from "../packages/cli/dist/integrations/index.js";
import { docsHtml } from "../packages/cli/dist/docs-html.js";
import { AGENTS_TEMPLATE } from "../packages/cli/dist/kuza-knowledge.js";
import {
  TARGETS,
  PROJECT_TARGETS,
  INSTALL_MODES,
  CUSTOM_MODULES,
  targetLines,
} from "../packages/cli/dist/project-plan.js";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = resolve(here, "..");
const siteDir = join(root, "site");
const cliPkg = JSON.parse(readFileSync(join(root, "packages", "cli", "package.json"), "utf8"));
const template = (name) => readFileSync(join(root, "packages", "cli", "templates", name), "utf8");
const write = (relative, content) => {
  const path = join(siteDir, relative);
  mkdirSync(resolve(path, ".."), { recursive: true });
  writeFileSync(path, content, "utf8");
};

if (!existsSync(join(root, "packages", "cli", "dist", "integrations", "index.js"))) {
  console.error("CLI dist is missing. Run `npm run build` before `node scripts/build-site.mjs`.");
  process.exit(1);
}

// 1. Public integration catalogue data (all statuses, English summaries).
const counts = { verified: 0, candidate: 0, planned: 0 };
const integrations = allIntegrations().map((definition) => {
  counts[definition.status] += 1;
  const summary = integrationSummary(definition);
  return {
    id: definition.id,
    name: definition.name,
    packageName: definition.packageName,
    category: definition.category,
    status: definition.status,
    testedWith: definition.testedWith ?? null,
    versionRange: definition.versionRange ?? null,
    summary: summary.summary,
    limitations: summary.limitations,
    gap: summary.gap ?? null,
    docs: definition.docs ?? null,
  };
});
const categoryCounts = {};
for (const item of integrations) categoryCounts[item.category] = (categoryCounts[item.category] ?? 0) + 1;
const categories = Object.entries(categoryCounts)
  .map(([id, count]) => ({ id, count }))
  .sort((a, b) => a.id.localeCompare(b.id));

const landingData = {
  version: cliPkg.version,
  coreVersion: CORE_VERSION,
  counts,
  total: integrations.length,
  categories,
  commandCount: CORE_COMMANDS.length,
  integrations,
};
write("data/integrations.js", `window.KUZA_DATA = ${JSON.stringify(landingData, null, 2)};\n`);
const featured = {
  react: siReact, vue: siVuedotjs, express: siExpress, zod: siZod,
  nextjs: siNextdotjs, nestjs: siNestjs, tailwindcss: siTailwindcss,
  fastify: siFastify, hono: siHono, koa: siKoa, axios: siAxios,
  dotenv: siDotenv, jsonwebtoken: siJsonwebtokens,
};
const help = spawnSync(process.execPath, [join(root, "packages/cli/dist/index.js"), "help"], {
  encoding: "utf8", env: { ...process.env, NO_COLOR: "1" },
});
if (help.status !== 0) throw new Error("Could not read CLI help");
write("data/cli-help.js", "window.KUZA_CLI_HELP = " + JSON.stringify(help.stdout.trim()) + ";\n");
const repl = spawnSync(process.execPath, [join(root, "packages/cli/dist/index.js"), "repl"], {
  input: "/exit\n", encoding: "utf8", env: { ...process.env, NO_COLOR: "1" },
});
if (repl.status !== 0) throw new Error("Could not read Kuza console help");
const replBanner = repl.stdout.split(/kuza\s*›/)[0].trim();
if (!replBanner) throw new Error("Console banner missing");
write("data/repl-help.js", "window.KUZA_REPL_BANNER = " + JSON.stringify(replBanner) + ";\n");
write("data/featured.js", `window.KUZA_FEATURED = ${JSON.stringify(
  Object.entries(featured).map(([id, icon]) => {
    const entry = integrations.find((item) => item.id === id);
    if (!entry) throw new Error("Missing integration: " + id);
    return { id, name: entry.name, status: entry.status, detail: entry.summary, icon: icon.path };
  }),
)};\n`);

// 4. Generated English documentation page and favicon.
write("docs.html", docsHtml());
write("favicon.svg", template("public/favicon.svg"));
const counterSource = readFileSync(join(siteDir, "counter.kuza"), "utf8");
const counter = compile(counterSource, { mode: "module", includeRuntime: false });
if (!counter.ok) throw new Error("Could not compile the landing counter");
const counterBundle = await build({
  stdin: { contents: counter.code, resolveDir: root, sourcefile: "counter.js" },
  bundle: true, format: "iife", globalName: "KuzaCounter", write: false,
  platform: "browser", target: "es2020", logLevel: "warning",
});
write("data/counter.js", counterBundle.outputFiles[0].text);

// Ship the same offline welcome experience with the CLI package.
const welcomeDir = join(root, "packages", "cli", "templates", "welcome");
for (const name of [
  "index.html", "styles.css", "app.js", "favicon.svg", "docs.html",
  "installer.html", "data/featured.js", "data/counter.js", "data/cli-help.js", "data/repl-help.js",

]) {
  const destination = join(welcomeDir, name);
  mkdirSync(resolve(destination, ".."), { recursive: true });
  copyFileSync(join(siteDir, name), destination);
}

console.log(
  `Built site/: ${counts.verified} verified / ${counts.candidate} candidate / ${counts.planned} planned integrations, ` +
    `CLI ${cliPkg.version}, core ${CORE_VERSION}`,
);

// 5. Optional static server.
if (process.argv.includes("--serve")) {
  const port = Number(process.env.PORT || 4173);
  const MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".md": "text/markdown; charset=utf-8",
  };
  const server = createServer((request, response) => {
    try {
      const urlPath = decodeURIComponent((request.url || "/").split("?")[0] || "/");
      const clean = normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
      let filePath = resolve(siteDir, `.${clean}`);
      if (!filePath.startsWith(siteDir + sep) && filePath !== siteDir) {
        response.writeHead(403);
        response.end("Forbidden");
        return;
      }
      if (existsSync(filePath) && !extname(filePath)) filePath = join(filePath, "index.html");
      if (!existsSync(filePath)) {
        response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        response.end("Not found");
        return;
      }
      response.writeHead(200, {
        "content-type": MIME[extname(filePath)] ?? "application/octet-stream",
        "cache-control": "no-store",
      });
      response.end(readFileSync(filePath));
    } catch {
      response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      response.end("Internal server error");
    }
  });
  server.listen(port, () => {
    console.log(`Serving site at http://localhost:${port}/ (installer: http://localhost:${port}/installer.html)`);
  });
}
