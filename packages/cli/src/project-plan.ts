/**
 * Pure project planning for Kuza.
 *
 * This module is intentionally free of Node.js APIs: the CLI (`kuza new`),
 * `kuza integrate` and the browser installer all call the same functions.
 * Anything that touches the filesystem (project detection, writing files,
 * merging package.json) stays in scaffold.ts.
 */

export const INSTALL_MODES = [
  "minimal",
  "standard",
  "full",
  "integration",
  "custom",
  "script",
] as const;
export type InstallMode = (typeof INSTALL_MODES)[number];

export const CUSTOM_MODULES = [
  "page",
  "script",
  "server",
  "mobile",
  "docs",
  "agent",
  "env",
  "readme",
  "gitignore",
  "integration",
] as const;
export type InstallModule = (typeof CUSTOM_MODULES)[number];

export const PROJECT_TARGETS = ["frontend", "backend", "mobile", "fullstack", "custom"] as const;
export type ProjectTarget = (typeof PROJECT_TARGETS)[number];

export interface TargetInfo {
  id: ProjectTarget;
  label: string;
  tagline: string;
  description: string;
  status: "available" | "foundation" | "configurable";
  defaultModules: InstallModule[];
  recommendedIntegrations: string[];
  runCommand: string;
  docsAnchor: string;
}

export const TARGETS: Record<ProjectTarget, TargetInfo> = {
  frontend: {
    id: "frontend",
    label: "Frontend",
    tagline: "Websites and browser apps",
    description:
      "Views, pages, state and styling in one .kuza file. Ships with a page shell, Tailwind classes and local documentation. React or Vue can be added as verified integrations.",
    status: "available",
    defaultModules: ["page", "docs", "readme", "gitignore"],
    recommendedIntegrations: ["react", "vue", "zustand"],
    runCommand: "npm run dev",
    docsAnchor: "frontend",
  },
  backend: {
    id: "backend",
    label: "Backend",
    tagline: "APIs and server-side programs",
    description:
      "A Node.js HTTP server written in Kuza with routes, JSON responses, environment configuration and error handling. Express, Fastify, Hono and Koa interoperate through verified integrations.",
    status: "available",
    defaultModules: ["server", "docs", "agent", "env", "readme", "gitignore"],
    recommendedIntegrations: ["express", "dotenv", "cors", "helmet", "pino"],
    runCommand: "npm run dev",
    docsAnchor: "backend",
  },
  mobile: {
    id: "mobile",
    label: "Mobile",
    tagline: "Installable mobile web app",
    description:
      "A mobile-first web app with a manifest and service worker. Use kuza android init and kuza android build to package it with Capacitor.",
    status: "foundation",
    defaultModules: ["mobile", "docs", "agent", "env", "readme", "gitignore"],
    recommendedIntegrations: [],
    runCommand: "npm run dev",
    docsAnchor: "mobile",
  },
  fullstack: {
    id: "fullstack",
    label: "Full-stack",
    tagline: "One project, browser and server",
    description:
      "A single Kuza project that contains both the frontend entry (main.kuza) and the backend entry (server.kuza). Run the site with npm run dev and the API with npm run server.",
    status: "available",
    defaultModules: ["page", "server", "docs", "agent", "env", "readme", "gitignore"],
    recommendedIntegrations: ["zod", "express", "dotenv"],
    runCommand: "npm run dev",
    docsAnchor: "fullstack",
  },
  custom: {
    id: "custom",
    label: "Custom",
    tagline: "Pick every capability",
    description:
      "Choose individual modules and integrations. This is the same configuration surface the CLI exposes through --with, --without and --integration.",
    status: "configurable",
    defaultModules: [],
    recommendedIntegrations: [],
    runCommand: "npm run dev",
    docsAnchor: "custom",
  },
};

export const ENV_EXAMPLE = [
  "# Copy this file to .env and paste your key.",
  "# .env is already in .gitignore, so it will not be committed.",
  "",
  "# Kuza works without any AI key. These variables only enable `kuza ai` and `kuza agent`.",
  "",
  "# OpenAI (default)",
  "# KUZA_AI_PROVIDER=openai",
  "# KUZA_AI_KEY=sk-...",
  "# KUZA_AI_MODEL=gpt-4o-mini",
  "",
  "# OpenRouter / Groq / Ollama / Freebuff — any OpenAI-compatible API",
  "# KUZA_AI_PROVIDER=openai",
  "# KUZA_AI_KEY=your-provider-key",
  "# KUZA_AI_BASE_URL=https://openrouter.ai/api/v1",
  "# KUZA_AI_MODEL=openai/gpt-4o-mini",
  "",
  "# Anthropic Claude",
  "# KUZA_AI_PROVIDER=anthropic",
  "# ANTHROPIC_API_KEY=sk-ant-...",
  "# KUZA_AI_MODEL=claude-3-5-sonnet-latest",
  "",
  "# Agent routing and behavior (routing models come from env; provider defaults are fallback)",
  "# KUZA_AI_MODEL_SIMPLE=gpt-4o-mini",
  "# KUZA_AI_MODEL_COMPLEX=claude-3-5-sonnet-latest",
  "# KUZA_AI_FALLBACK_MODEL=openai/gpt-4o-mini",
  "# KUZA_AI_ROUTE=auto          # auto|simple|medium|complex|off",
  "# KUZA_AI_MODE=precise        # precise|creative|engineering",
  "# KUZA_AI_MAX_TOKENS=150000",
  "# KUZA_AI_MAX_STEPS=24",
  "# KUZA_AI_FETCH_HOSTS=example.com,raw.githubusercontent.com",
  "",
].join("\n");

export interface PlanFile {
  path: string;
  content: string;
  integration?: string;
}

export interface TemplateBundle {
  [name: string]: string;
}

export interface BasePlanContext {
  templates: TemplateBundle;
  packageName: string;
  target?: ProjectTarget | null;
  docsHtml?: string;
  agentTemplate?: string;
}

export interface BasePlan {
  files: PlanFile[];
  scripts: Record<string, string>;
}

export interface ResolveInstallOptions {
  target?: string;
  mode?: string;
  scriptOnly?: boolean;
  with?: string[];
  without?: string[];
}

export interface ResolvedInstallConfig {
  ok: boolean;
  error?: string;
  target: ProjectTarget | null;
  mode: InstallMode;
  modules: InstallModule[];
  warnings: string[];
}

export function normalizeTarget(value: string | undefined): ProjectTarget | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  if (["full-stack", "full_stack", "full"].includes(normalized)) return "fullstack";
  return (PROJECT_TARGETS as readonly string[]).includes(normalized)
    ? (normalized as ProjectTarget)
    : undefined;
}

export function normalizeMode(value: string | undefined): InstallMode | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "smart" || normalized === "auto") return "standard";
  return (INSTALL_MODES as readonly string[]).includes(normalized)
    ? (normalized as InstallMode)
    : undefined;
}

function uniqueModules(values: InstallModule[]): InstallModule[] {
  return [...new Set(values)];
}

/**
 * Resolve target, mode and modules. When a target is supplied without an
 * explicit mode, the target's default module set is used. An explicit mode
 * keeps its historical meaning so existing scripts do not change behaviour.
 */
export function resolveInstallConfig(options: ResolveInstallOptions = {}): ResolvedInstallConfig {
  const warnings: string[] = [];
  const rawTarget = options.target;
  const target = normalizeTarget(rawTarget);
  if (rawTarget && !target) {
    return {
      ok: false,
      error: `Unknown target "${rawTarget}". Use: ${PROJECT_TARGETS.join(", ")}.`,
      target: null,
      mode: "standard",
      modules: [],
      warnings,
    };
  }

  const rawMode = options.mode ?? (options.scriptOnly ? "script" : undefined);
  let mode = normalizeMode(rawMode ?? (target === "custom" ? "custom" : "standard"));
  if (!mode) {
    return {
      ok: false,
      error: `Unknown install mode "${String(rawMode)}". Use: ${INSTALL_MODES.join(", ")}.`,
      target: target ?? null,
      mode: "standard",
      modules: [],
      warnings,
    };
  }

  const requestedWith = (options.with ?? []).flatMap((value) => value.split(",")).map((v) => v.trim()).filter(Boolean);
  const requestedWithout = (options.without ?? []).flatMap((value) => value.split(",")).map((v) => v.trim()).filter(Boolean);
  for (const name of [...requestedWith, ...requestedWithout]) {
    if (!(CUSTOM_MODULES as readonly string[]).includes(name)) {
      return {
        ok: false,
        error: `Unknown module "${name}". Available modules: ${CUSTOM_MODULES.join(", ")}.`,
        target: target ?? null,
        mode,
        modules: [],
        warnings,
      };
    }
  }

  let modules: InstallModule[] = [];
  if (target === "custom") {
    if (requestedWith.length === 0) {
      return {
        ok: false,
        error: `Custom target requires at least one module. Available: ${CUSTOM_MODULES.join(", ")}.`,
        target,
        mode: "custom",
        modules: [],
        warnings,
      };
    }
    mode = "custom";
    modules = requestedWith as InstallModule[];
  } else if (target && (mode === "standard" || mode === "full")) {
    modules = [...TARGETS[target].defaultModules];
  } else if (mode === "standard") {
    // Empty/existing detection is applied by scaffold; modules below are the
    // "fresh empty project" default and are trimmed for existing projects.
    modules = ["page", "docs", "readme", "gitignore"];
  } else if (mode === "full") {
    modules = ["page", "docs", "agent", "env", "readme", "gitignore"];
  } else if (mode === "script") {
    modules = ["script"];
  } else if (mode === "minimal") {
    modules = [];
  } else if (mode === "integration") {
    modules = ["integration"];
  } else if (mode === "custom") {
    if (requestedWith.length === 0) {
      return {
        ok: false,
        error: `Custom mode requires --with <modules>. Available: ${CUSTOM_MODULES.join(", ")}.`,
        target: null,
        mode,
        modules: [],
        warnings,
      };
    }
    modules = requestedWith as InstallModule[];
  }

  if (target !== "custom" && mode === "standard") {
    modules.push(...(requestedWith as InstallModule[]));
  }
  if (modules.includes("page") && modules.includes("mobile")) {
    return { ok: false, error: "Modules page and mobile both create main.kuza. Choose one.", target: target ?? null, mode, modules: [], warnings };
  }
  if (modules.includes("page") && modules.includes("script")) {
    return {
      ok: false,
      error: "Modules page and script cannot be combined: both create main.kuza.",
      target: target ?? null,
      mode,
      modules: [],
      warnings,
    };
  }

  for (const name of requestedWithout) modules = modules.filter((module) => module !== name);

  return {
    ok: true,
    target: target ?? null,
    mode,
    modules: uniqueModules(modules),
    warnings,
  };
}

/** Template names required by a module set. */
export function templateNamesForModules(modules: InstallModule[]): string[] {
  const names = new Set<string>();
  for (const module of modules) {
    if (module === "page") {
      names.add("index.html");
      names.add("main.kuza");
      for (const name of ["counter-local-init.kuza", "counter-local-actions.kuza", "counter-api-init.kuza", "counter-api-actions.kuza"]) names.add(name);
      names.add("public/favicon.svg");
      names.add("public/styles.css");
    }
    if (module === "script") names.add("main-script.kuza");
    if (module === "server") names.add("server.kuza");
    if (module === "mobile") {
      names.add("index.html");
      names.add("main.kuza");
      for (const name of ["counter-local-init.kuza", "counter-local-actions.kuza", "counter-api-init.kuza", "counter-api-actions.kuza"]) names.add(name);
      names.add("public/favicon.svg");
      names.add("public/styles.css");
      names.add("public/manifest.webmanifest");
      names.add("public/sw.js");
      names.add("public/install.js");
      names.add("public/icon-192.png");
      names.add("public/icon-512.png");
    }
    if (module === "docs") names.add("START.md");
  }
  return [...names];
}

function readme(packageName: string, target: ProjectTarget | null): string {
  const targetLine =
    target === "backend"
      ? "A Kuza backend: routes, JSON responses and environment configuration."
      : target === "mobile"
        ? "A mobile-first Kuza app. Install it from the browser; it works offline after the first load."
        : target === "fullstack"
          ? "A full-stack Kuza project: a browser entry and an HTTP server in one project."
          : "A site built with Kuza.";
  const runLines =
    target === "backend"
      ? "npm install\nnpm run dev        # starts the HTTP server"
      : target === "fullstack"
        ? "npm install\nnpm run dev        # browser entry\nnpm run server     # HTTP API"
        : "npm install\nnpm run dev";
  const extra =
    target === "mobile"
      ? "\n- Open the site on a phone (or use your browser's device toolbar) and choose **Add to Home Screen**.\n- `public/manifest.webmanifest` and `public/sw.js` control the installable app shell.\n"
      : target === "fullstack"
        ? "\n- `main.kuza` is the browser entry.\n- `server.kuza` is the HTTP entry: `kuza serve server.kuza`.\n"
        : target === "backend"
          ? "\n- `server.kuza` is the HTTP entry: `kuza serve server.kuza`.\n- Add routes with `route` and send JSON with `respond`.\n"
          : "";
  return `# ${packageName}

${targetLine}

\`\`\`bash
${runLines}
\`\`\`

- \`kuza docs\` — open the local reference (\`public/docs.html\`) with every command.
- \`START.md\` — short getting-started guide.
- \`.env.example\` — AI setup example (copy it to \`.env\`). Kuza runs without any AI key.
${extra}
`;
}

/** Build the base (non-integration) files and npm scripts for a module set. */
export function planBaseFiles(modules: InstallModule[], ctx: BasePlanContext): BasePlan {
  const moduleSet = new Set(modules);
  const files: PlanFile[] = [];
  const template = (name: string): string => ctx.templates[name] ?? "";
  const starter = (): string => {
    const kind = moduleSet.has("server") ? "api" : "local";
    return template("main.kuza")
      .replace("## COUNTER_INIT", template(`counter-${kind}-init.kuza`))
      .replace("## COUNTER_ACTIONS", template(`counter-${kind}-actions.kuza`))
      .replace("## INSTALL_ACTION", moduleSet.has("mobile") ? 'button >> <"Install app", installApp, "secondary-button install-button">;' : "");
  };

  if (moduleSet.has("page")) {
    files.push({ path: "index.html", content: template("index.html") });
    files.push({ path: "public/favicon.svg", content: template("public/favicon.svg") });
    files.push({ path: "public/styles.css", content: template("public/styles.css") });
    files.push({ path: "main.kuza", content: starter() });
  }
  if (moduleSet.has("script")) {
    files.push({ path: "main.kuza", content: template("main-script.kuza") });
  }
  if (moduleSet.has("server")) {
    files.push({ path: "server.kuza", content: template("server.kuza") });
  }
  if (moduleSet.has("mobile")) {
    files.push({ path: "index.html", content: template("index.html").replace("<!-- MOBILE_ASSETS -->", '<link rel="manifest" href="/manifest.webmanifest" />\n    <script defer src="/install.js"></script>') });
    files.push({ path: "main.kuza", content: starter() });
    files.push({ path: "public/favicon.svg", content: template("public/favicon.svg") });
    files.push({ path: "public/styles.css", content: template("public/styles.css") });
    files.push({ path: "public/manifest.webmanifest", content: template("public/manifest.webmanifest") });
    files.push({ path: "public/sw.js", content: template("public/sw.js") });
    files.push({ path: "public/install.js", content: template("public/install.js") });
    files.push({ path: "public/icon-192.png", content: template("public/icon-192.png") });
    files.push({ path: "public/icon-512.png", content: template("public/icon-512.png") });
  }
  if (moduleSet.has("docs")) {
    files.push({ path: "START.md", content: template("START.md") });
    files.push({ path: "public/docs.html", content: ctx.docsHtml ?? "" });
  }
  if (moduleSet.has("agent")) files.push({ path: "AGENTS.md", content: ctx.agentTemplate ?? "" });
  if (moduleSet.has("env")) files.push({ path: ".env.example", content: ENV_EXAMPLE });
  if (moduleSet.has("readme")) {
    files.push({ path: "README.md", content: readme(ctx.packageName, ctx.target ?? null) });
  }
  if (moduleSet.has("gitignore")) {
    files.push({ path: ".gitignore", content: "node_modules/\ndist/\n.env\n" });
  }

  return { files, scripts: planScripts(modules, ctx.target ?? null) };
}

/** npm scripts implied by the selected modules and target. */
export function planScripts(modules: InstallModule[], target: ProjectTarget | null): Record<string, string> {
  const moduleSet = new Set(modules);
  const scripts: Record<string, string> = {};
  const hasBrowser = moduleSet.has("page") || moduleSet.has("script") || moduleSet.has("mobile");
  const hasServer = moduleSet.has("server");

  if (hasBrowser) {
    scripts.dev = "kuza dev";
    scripts.start = "kuza dev";
  }
  if (hasServer && !hasBrowser) {
    scripts.dev = "kuza serve server.kuza";
    scripts.start = "kuza serve server.kuza";
  }
  if (hasBrowser || hasServer) {
    scripts.build = "kuza build";
    scripts.check = "kuza check";
  }
  if (hasServer && hasBrowser) {
    scripts.dev = "kuza dev --with-server";
    scripts.start = "kuza dev --with-server";
    scripts.server = "kuza serve server.kuza";
  }
  return scripts;
}

/** Human-readable target summary used by `kuza new --list-targets` and docs. */
export function targetLines(): string[] {
  return PROJECT_TARGETS.filter((id) => id !== "custom").map((id) => {
    const info = TARGETS[id];
    return `${info.id.padEnd(10)} ${info.tagline.padEnd(34)} ${info.status}`;
  });
}
