# Kuza

## Getting started

In an empty folder, run `npm create kuza@latest`, then `npm run dev`.
The creator asks about optional backend and mobile web features. In an existing
project, run `npm install kuza-lang` to add the CLI without generating files.
Run `npx kuza help` for commands and `npx kuza docs` for the offline reference.
Use `npx kuza welcome` to open the bundled landing page.

The compiler and runtime are in `kuza-core`. The CLI, templates and offline
documentation are in `kuza-lang`. The `create-kuza` package provides the
interactive project creator. Release instructions are in [docs/RELEASING.md](docs/RELEASING.md).



Kuza is a small programming language for websites, console programs and compact
HTTP backends. It compiles to plain JavaScript and stays readable: `:` for
variables, `>>` for commands, `<...>` for arguments, `[ ... ]` for blocks,
`? ... >> [ ... ] || [ ... ]` for conditions, and SQL-like queries for tables.

```kuza
:count = 0;

view App<> >> [
  body<"p-8"> >> [
    heading >> <"Hello, Kuza!", "text-3xl font-bold">;
    para >> <"Count: {count}", "text-orange-400">;
    button >> <"Add one", increase, "rounded bg-orange-500 px-4 py-2">;
  ];
  render;
];

func increase<> >> [
  count = count + 1; // the screen updates automatically
];
```

## Packages

| Package | What it is |
| --- | --- |
| `kuza-core` | Compiler and runtime: `compile`, `run`, `parse`, commands, runtime helpers. Use it to embed Kuza in Node.js, React, an editor or your own tool. |
| `kuza-lang` | The `kuza` CLI: `new`, `dev`, `build`, `check`, `serve`, `docs`, `ai`, `agent`, REPL. Depends on `kuza-core`. |
| `kuza-vscode` | VS Code extension: syntax highlighting, completion, diagnostics and Run/Dev/Build/AI commands. |

## Installation is separate from project creation

Installing the CLI never scaffolds or modifies a project. The `kuza-lang`
postinstall script only prints guidance (global installs stay quiet, and
`KUZA_NO_POSTINSTALL=1` silences it). No starter files, dependencies or scripts
are added behind your back.

Create a project explicitly with the interactive creator:

```bash
npm create kuza@latest -- my-app
cd my-app
npm run dev
```

To add Kuza to an existing project, use `npx kuza new . --mode minimal`. It
adds only `package.json` (if missing) and the `kuza-lang` dependency, keeping
existing files and scripts untouched. Preview any plan with `--dry-run`.

## Development targets

A target describes what you are building. The same planner is shared by the CLI,
the interactive wizard, the browser installer and the generated docs.

| Target | Status | What you get | Default modules | Recommended verified integrations |
| --- | --- | --- | --- | --- |
| `frontend` | available | Website or browser app: `view`, pages, state and styling in `main.kuza`. | `page`, `docs`, `readme`, `gitignore` | `react`, `vue`, `zustand` |
| `backend` | available | HTTP server in `server.kuza` with routes, JSON responses and env configuration. | `server`, `docs`, `agent`, `env`, `readme`, `gitignore` | `express`, `dotenv`, `cors`, `helmet`, `pino` |
| `mobile` | foundation | Installable mobile web app: mobile-first shell, Web App Manifest and service worker. | `mobile`, `docs`, `agent`, `env`, `readme`, `gitignore` | none yet |
| `fullstack` | available | One project with both `main.kuza` and `server.kuza`. | `page`, `server`, `docs`, `agent`, `env`, `readme`, `gitignore` | `zod`, `express`, `dotenv` |
| `custom` | configurable | Pick every module with `--with` and `--without`. | chosen explicitly | chosen explicitly |

```bash
npx kuza new site --target frontend
npx kuza new api --target backend
npx kuza new pocket --target mobile
npx kuza new shop --target fullstack --integration zod
npx kuza new lib --target custom --with server,docs,agent --integration express
npx kuza new --list-targets
```

Mobile is a **PWA foundation**, not a native app package yet. Capacitor is a
`candidate` integration, and React Native/Expo/Flutter entries are `planned`;
none of them can be installed with `kuza integrate`. See
[docs/mobile.md](docs/mobile.md) for what is covered and what remains.

## Install modes

Modes decide how much scaffolding is written. Existing files are preserved
unless `--force` is passed, a monorepo root requires `--allow-root`, and a
malformed `package.json` is left untouched with a warning.

| Mode | Behavior |
| --- | --- |
| `minimal` | Adds `package.json` with the `kuza-lang` dependency only. No starter files, scripts or directories. |
| `standard` | Smart default: a new or empty folder gets the starter for the target (or a browser starter when no target is given); an existing project gets only the `kuza-lang` dependency; an existing Kuza project is not overwritten. |
| `full` | Adds every starter file for the target, creating what is missing while keeping existing files unless `--force` is passed. |
| `integration` | Adds only the selected verified integration (`--integration <id>` is required). |
| `custom` | Uses exactly the modules listed with `--with` (optionally trimmed with `--without`). |
| `script` | A single console program in `main.kuza`; no page shell. |

Modules: `page`, `script`, `server`, `mobile`, `docs`, `agent`, `env`, `readme`,
`gitignore`, `integration`. `page` and `script` cannot be combined because both
create `main.kuza`.

```bash
npx kuza new . --mode minimal                  # add Kuza to an existing project
npx kuza new app --mode script                 # console starter
npx kuza new . --mode custom --with page,docs  # explicit module list
npx kuza new . --dry-run                       # print the plan without writing
npx kuza new . --force                         # allow overwriting existing files
npx kuza new . --allow-root                    # allow a monorepo workspace root
```

The install report shows detected project type, target, mode, created, updated
and skipped files, dependencies, scripts, integrations and next steps. Pass
`--json` for a machine-readable report.

## Tables and data

Tables are in-memory row collections with declared columns. They are not a SQL
database, but they provide readable `insert`, `select`, `update`, `delete`,
`orderBy`, `groupBy` and `sumBy` operations. Use `tableSave` / `tableLoad` for
JSON persistence, or a verified integration such as `better-sqlite3` for SQLite.

```kuza
:users = table<id, name, age>;
insert into users values <1, "Ava", 17>;
insert into users values <2, "Ben", 22>;

log >> select name from users where age >= 18 order by age desc;
update users set age = 18 where id = 1;
tableSave >> <users, "users.json">;
```

## npm packages and JS interoperability

Import an npm package with `use "package-name"`. It compiles to a dynamic
`import()`, so the package must be installed (`npm install lodash`); in a
browser you need an import map or a bundler. Built-in modules (`math`, `time`,
`random`, `text`, `json`) and local `.kuza` files (`use "./helpers.kuza"`) work
without installation.

```kuza
use "lodash";
log >> lodash.chunk<[1, 2, 3, 4], 2>;
```

To call Kuza functions from React, Vue, Node.js or Express, compile a file as an
ES module:

```bash
npx kuza build logic.kuza --lib     # writes logic.js with exported functions
```

```js
import { total } from "./logic.js";
console.log(total([1, 2, 3])); // 6
```

Generate TypeScript declarations with `npx kuza types logic.kuza --out dist/types`
(see [docs/typescript.md](docs/typescript.md)).

## Verified integrations

`kuza integrate <id>` installs only `verified` integrations: real adapters with
real packages, generated examples, documented limits and end-to-end tests. The
catalogue currently tracks **45 verified**, **68 candidate** and **74 planned**
entries (187 total). Candidate and planned entries are refused until they have
a real adapter and tests.

```bash
npx kuza integrations                          # verified entries and roadmap counts
npx kuza integrations --status verified
npx kuza integrations --search zod
npx kuza integrations --category backend
npx kuza integrations --json
npx kuza inspect zod                           # installed version, range, diagnostics
npx kuza integrate zod                         # safe install, never overwrites files
npx kuza integrate zod --check                 # dry-run preflight
```

| id | Package | Tested with | What it adds |
| --- | --- | --- | --- |
| `zod` | `zod` | 4.6.7 | Runtime schema validation |
| `dayjs` | `dayjs` | 1.11.23 | Dates and formatting |
| `react` | `react` | 19.3.1 | Kuza functions in React components |
| `express` | `express` | 5.3.0 | Express 5 server calling Kuza logic |
| `lodash` | `lodash` | 4.18.1 | Array, object and string utilities |
| `semver` | `semver` | 7.8.6 | Semver parsing and ranges |
| `marked` | `marked` | 18.4.2 | Markdown to HTML |
| `ms` | `ms` | 2.1.3 | Duration parsing and formatting |
| `pluralize` | `pluralize` | 8.0.0 | Plural forms |
| `qs` | `qs` | 6.17.2 | Query strings |
| `dotenv` | `dotenv` | 18.0.10 | `.env` configuration |
| `yaml` | `yaml` | 2.9.1 | YAML parse and stringify |
| `uuid` | `uuid` | 14.0.3 | UUID generation |
| `nanoid` | `nanoid` | 6.0.2 | Short unique IDs |
| `cookie` | `cookie` | 2.0.2 | HTTP cookie parsing and serialization |
| `jsonwebtoken` | `jsonwebtoken` | 9.0.3 | JWT signing and verification |
| `minimatch` | `minimatch` | 11.0.19 | Glob matching |
| `picocolors` | `picocolors` | 1.1.1 | Tiny terminal colors |
| `validator` | `validator` | 13.15.35 | Email, URL and string validators |
| `slugify` | `slugify` | 1.6.9 | URL-friendly slugs |
| `ajv` | `ajv` | 8.20.0 | JSON Schema validation |
| `chalk` | `chalk` | 6.0.1 | Terminal styling |
| `moment` | `moment` | 2.31.0 | Dates and formatting |
| `cors` | `cors` | 2.8.6 | CORS middleware |
| `helmet` | `helmet` | 9.0.0 | Security headers |
| `pino` | `pino` | 10.4.0 | Structured JSON logging |
| `supertest` | `supertest` | 7.3.2 | HTTP assertions |
| `undici` | `undici` | 8.14.1 | Fetch, Request and Response |
| `better-sqlite3` | `better-sqlite3` | 13.2.0 | Local SQLite database |
| `zustand` | `zustand` | 5.1.0 | Client state store |
| `ws` | `ws` | 8.23.4 | WebSocket connections |
| `glob` | `glob` | 15.0.9 | Filesystem globbing |
| `vue` | `vue` | 3.5.48 | Vue reactivity and logic interop |
| `json5` | `json5` | 2.2.3 | JSON5 parsing |
| `axios` | `axios` | 1.22.0 | HTTP client |
| `date-fns` | `date-fns` | 4.4.0 | Functional date utilities |
| `rxjs` | `rxjs` | 7.8.2 | Observables and streams |
| `ramda` | `ramda` | 0.32.0 | Functional utilities |
| `koa` | `koa` | 3.3.1 | Koa HTTP framework |
| `hono` | `hono` | 5.0.3 | Hono web framework |
| `fastify` | `fastify` | 5.12.10 | Fastify HTTP framework |
| `cheerio` | `cheerio` | 1.2.0 | HTML parsing with selectors |
| `js-yaml` | `js-yaml` | 5.6.1 | YAML load and dump |
| `debug` | `debug` | 4.4.3 | Namespaced debug logging |
| `lru-cache` | `lru-cache` | 11.6.3 | LRU cache |

Each verified integration has a guide in
[docs/integrations/README.md](docs/integrations/README.md) (catalog, status
rules and all 45 guides). Third-party adapters use the Adapter SDK documented in
[docs/adapters.md](docs/adapters.md):

```bash
npx kuza adapters                               # discover and validate adapters
npx kuza adapters --apply acme-forms --dry-run
npx kuza remove                                 # remove kuza-lang, keep project files
```

## Documentation and local docs

Official documentation is English-only. The command reference contains 202
built-in commands in 18 categories, all 14 structures and 20 keywords:

- `docs/commands.md` is generated from `packages/core/commands.json`.
- `npx kuza docs` ensures `public/docs.html` exists and opens it. The page is
  self-contained, works offline, and includes sidebar navigation, search across
  commands/structures/keywords/sections, target and mode tables, mobile,
  backend, TypeScript, integration and AI guidance.
- Starters include `public/docs.html` and `START.md`.

Official guides:

- [Command reference](docs/commands.md)
- [Integration catalog](docs/integrations/README.md)
- [Adapter SDK](docs/adapters.md)
- [Mobile and PWA](docs/mobile.md)
- [TypeScript interop](docs/typescript.md)
- [Benchmarks](docs/benchmarks.md)
- [Language design and semantics](KUZA_LANGUAGE_DESIGN.md)

## Landing page and interactive installer

The repository includes a static landing page and a browser installer that use
the real catalogue and the same pure planner as the CLI (`project-plan.ts`,
bundled for the browser):

```bash
npm run site         # builds site/ and site/docs.html
npm run site:serve   # builds and serves http://localhost:4173
```

Open `http://localhost:4173/` for the landing page,
`http://localhost:4173/installer.html` for the interactive installer and
`http://localhost:4173/docs.html` for the full documentation page. The
installer lets you choose a target, mode, modules and verified integrations,
previews the files that will be created, syncs the configuration to the URL and
prints the equivalent CLI command. It is a configuration and preview tool; the
CLI writes project files.

## Mobile and PWA foundation

`--target mobile` scaffolds an installable Progressive Web App:

- `index.html` with mobile viewport, theme color, manifest link and service
  worker registration.
- `main.kuza` with a mobile-first touch-friendly starter.
- `public/manifest.webmanifest` with standalone display, orientation, colors
  and icon metadata.
- `public/sw.js` caching the app shell and falling back to cached responses
  offline after the first load.

```bash
npx kuza new pocket-app --target mobile
cd pocket-app
npm install
npm run dev      # open on a phone or use the browser device toolbar
npm run build    # dist/ includes the manifest and service worker
```

Serve the built app over HTTPS or localhost and use "Add to Home Screen" in a
mobile browser. Native packaging, push notifications, app store submission,
native APIs and real device/emulator tests are not included yet; Capacitor is
`candidate`, React Native/Expo and Flutter are `planned`. Full details:
[docs/mobile.md](docs/mobile.md).

## AI assistant and agent (optional)

Kuza works without any AI key: compilation, run, dev server, build, check, docs
and integrations never require network access. AI features are opt-in.

`kuza ai` is the single entry point. It answers questions from project files
(and optional URLs), or switches to editing mode when the request asks for
changes. `kuza agent` always runs the developer agent.

```bash
npx kuza ai --doctor                              # diagnose configuration; no network call
npx kuza ai "explain main.kuza"                   # read-only answer
npx kuza ai "add a dark theme"                    # switches to the agent for edits
npx kuza ai "review https://example.com/docs and add a section"
npx kuza agent "add a pricing section from users.json"
npx kuza agent --init                             # create AGENTS.md rules
npx kuza agent --print-prompt                     # show the system prompt and mode
npx kuza agent --mode engineering "optimize tables"  # precise | creative | engineering
npx kuza agent --doctor                           # AI setup plus project context
npx kuza doctor                                   # diagnose global kuza / PATH issues
npx kuza upgrade                                  # update kuza-lang in this project
```

In the REPL (`kuza` without arguments), `/ai` and `/agent` are available along
with `/mode precise|creative|engineering` and `/ai add-command "..."`.

Key properties:

- **Project rules:** `AGENTS.md`, `KUZA.md` or `CLAUDE.md`; default target
  scaffolds create `AGENTS.md`.
- **Language knowledge:** generated from the compiler and catalogue (202
  commands, tables, views, backend, npm modules, core/CLI versions). Run
  `npm run generate` after adding commands and the model context updates.
- **Context and memory:** file map in `.kuza/agent/project-map.json`, decisions
  in `.kuza/agent/project-memory.md`, task state in `.kuza/agent/task-state.json`.
  Long histories are compressed.
- **Routing and budget:** optional simple/complex/fallback models, token limits
  and route levels. Model names come from environment variables; no models are
  hard-coded in the core.
- **QA loop:** after edits the agent runs `check`, reads diagnostics and fixes
  errors; `done` is available only when the project compiles.
- **Tools:** `plan`, `list`, `info`, `glob`, `grep`, `read`, `write`, `append`,
  `replace`, `delete`, `mkdir`, `check`, `run`, `install`, `fetch`, `version`,
  `upgrade`, `done`.
- **Safety:** stays inside the project, skips `.env` and secrets, filters tool
  results, fetches only allowed hosts, runs commands without a shell, asks before
  writes/installs/mkdirs unless `--yes` is given, and never runs `npm publish` or
  `git push`.

Configure a provider by copying `.env.example` to `.env` and uncommenting one
block. `.env` is already ignored by git.

| Variable | Purpose |
| --- | --- |
| `KUZA_AI_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | Provider API key |
| `KUZA_AI_PROVIDER`, `KUZA_AI_MODEL`, `KUZA_AI_BASE_URL` | Provider, model and OpenAI-compatible base URL |
| `KUZA_AI_MODEL_SIMPLE`, `KUZA_AI_MODEL_COMPLEX` | Models for simple and complex tasks |
| `KUZA_AI_FALLBACK_MODEL` | Fallback model when the primary model is unavailable |
| `KUZA_AI_ROUTE=auto\|simple\|medium\|complex\|off` | Force or disable routing level |
| `KUZA_AI_MODE=precise\|creative\|engineering` | Agent behavior style |
| `KUZA_AI_MAX_TOKENS`, `KUZA_AI_MAX_STEPS` | Token and step budgets |
| `KUZA_AI_FETCH_HOSTS` | Comma-separated hosts allowed for agent `fetch` |

Without a key, `kuza check`, `kuza build`, `kuza docs`, `kuza ai --doctor`,
`kuza agent --doctor` and `kuza agent --print-prompt` remain useful read-only
diagnostics.

## Highlights in 0.5.x

- Shared project planner with targets (`frontend`, `backend`, `mobile`,
  `fullstack`, `custom`), modes and modules; interactive `kuza new` wizard;
  matching browser installer and landing page with the real integration
  catalogue.
- Side-effect-free postinstall: installing `kuza-lang` never scaffolds files;
  project creation is explicit through `kuza new`.
- 45 verified integrations with generated English guides, `kuza integrations`,
  `kuza integrate <id>`, `kuza inspect` and safe `kuza remove`; roadmap entries
  are clearly separated as candidate/planned and refused by `kuza integrate`.
- Async/await support: `async func` / `async view`, `await` expressions,
  automatic async functions for async commands, `foreach await`, promise
  combinators (`all`, `allSettled`, `race`, `any`, `timeout`, `retry`,
  `mapAsync`, `filterAsync`, `forEachAsync`, `collectAsync`) and cancellation
  helpers.
- Installable mobile PWA foundation (`--target mobile`): manifest, service
  worker, mobile shell and touch-friendly starter.
- English-only documentation pipeline: `docs/commands.md` (202 commands,
  14 structures, 20 keywords), generated `site/docs.html` and local
  `public/docs.html` with sidebar search, English integration guides and
  VS Code snippet descriptions.
- Optional AI assistant/agent improvements: unified `kuza ai`, `kuza agent`
  modes, project map/memory, QA loop, `kuza ai --doctor` and
  `kuza agent --doctor`.
- Hardened dev server, build and check behavior, local module resolution,
  isolated `run()`, request-scoped server context, and the monorepo shared
  contract example (`examples/monorepo-shared-contract`).

## VS Code extension

1. Install **Kuza** from the Extensions view (Ctrl+Shift+X) if it is published
   in your Marketplace.
2. To install locally, run `npm run package:vscode`, then use **Install from
   VSIX...** in VS Code and select the generated
   `packages/vscode/kuza-vscode-*.vsix`.
3. Publishing to the Marketplace requires the owner's publisher account and
   `npm run publish:vscode` with a personal access token.

Details: [packages/vscode/README.md](packages/vscode/README.md).

## Development

```bash
npm install
npm run build
npm test
npm run generate              # regenerate commands.generated.ts, docs/commands.md, VS Code artifacts
npm run docs:integrations     # regenerate docs/integrations/*.md from the built CLI catalogue
npm run site                  # rebuild site/ incl. site/docs.html
npm run site:serve            # serve site/ at http://localhost:4173
npm run bench                 # run benchmarks
```

`npm run build` builds `kuza-core`, then `kuza-lang`, then `kuza-vscode`.
Tests import compiled `dist` output, so build before testing. `commands.json` is
the single source of truth for built-in commands: edit it, then run
`npm run generate`; do not edit `commands.generated.ts` by hand. Generated
official documentation uses the English overlay in
`packages/cli/templates/docs-en.json`, and integration output uses
`packages/cli/templates/integrations-en.json`.

License: MIT. The project was started by Frebuffalo; the language and
architecture continue to evolve.
