# Kuza language design

This document records Kuza's design principles, current semantics and rules for
future evolution. It follows the source (`packages/core/src/*`,
`packages/cli/src/*`, `commands.json`) and describes implemented behavior;
anything that is only a proposal is explicitly marked **direction** or **not
implemented**.

Status: Kuza 0.5.x, after Phase 0 stabilization and Phase 1 async/await work.

## 1. Philosophy

Kuza is a small language that compiles to readable JavaScript and runs without
its own virtual machine: in Node.js, in the browser and as an embeddable module
for React, Vue, Node.js or another JavaScript host.

Principles:

1. **One language for scripts, pages and servers.** The same variables,
   functions, collections, tables and commands work in `kuza run`, in a browser
   page (`view`/`render`) and in HTTP handlers (`kuza serve`).
2. **Readability over brevity.** The syntax is built around words and visible
   separators: `:` for declarations, `>>` for command calls, `<...>` for
   arguments, `[ ... ]` for blocks, `? ... >> [ ... ] || [ ... ]` for branches
   and SQL-like words for table queries.
3. **Predictable JavaScript output.** Reading generated code should let a
   developer understand what Kuza does. There is no hidden runtime VM and no
   mandatory framework.
4. **Explicit, honest integrations.** Packages are used as they are; an
   integration is an adapter, configuration and example on top of the real
   package. Catalogue status (`verified`, `candidate`, `planned`) reflects real
   tests, not aspiration.
5. **Works without AI.** The compiler, CLI, dev server, docs and integrations
   never require network access or an API key. AI assistance is optional and
   read-only diagnostics work without configuration.
6. **Reversible project changes.** Installing the CLI never scaffolds files.
   Project creation is explicit (`kuza new`), existing files are kept unless
   `--force` is passed, and `kuza remove` removes only the dependency.

## 2. Execution model

```text
.kuza source
  -> lexer.ts       tokens with positions
  -> parser.ts      AST (ast.ts); local `use` modules are expanded here
  -> codegen.ts     JavaScript + embedded runtime (runtime.ts)
  -> run()/CLI      execution in Node.js or a browser
```

- `compile()` returns `{ ok, code, errors }` and does not throw for user
  programs (`compileOrThrow` is the throwing convenience wrapper).
- In `runtime` mode the program is wrapped in an async entry point, so
  top-level async commands (`wait`, `prompt`, `readFile`, `httpGet`, ...) work.
- In `module` mode top-level `func`/`async func` declarations are exported as
  ES module functions and the runtime `__kz` is embedded. This is the
  integration boundary for React, Vue, Express and other JS hosts.
- In `body` mode only the block body is generated (used by previews/tests).
- The runtime is an ordinary JavaScript object embedded into each compiled
  file. Compiled output does not require `kuza-core` at runtime.
- `run()` passes the dynamic import function as an argument rather than
  mutating `globalThis`, so parallel runs remain isolated.

## 3. Current syntax

### Variables and assignment

```kuza
:name = "Ava";             ## declaration
:count = 0;

func increase<> >> [
  count = count + 1;       ## assignment to an existing variable
];
```

`:` declares a variable. Inside a block (`func`, branch, loop), a repeated
`:name = ...` for an already visible variable compiles to assignment rather
than a new declaration; this keeps counters in loops and handlers natural.
Destructuring is supported:

```kuza
:[a, b] = pair;
:{name, age} = user;
```

### Commands and calls

```kuza
log >> "Hello";
:items = filter >> <numbers, (x) -> x > 0>;
respond >> <{ ok: true }, 200>;
heading >> <"Title", "text-2xl">;
```

- `command >> argument;` calls a command with one argument.
- `command >> <a, b, c>;` calls it with several arguments.
- `command >> [ ... ];` is a block command (`view`, `card`, `body`, ...).
- `command;` calls a command with no arguments (`render;`).
- A zero-argument command (`id`, `uuid`, `now`, `today`) never shadows a
  local variable or parameter with the same name: if the name is in scope it
  is an identifier, not a command.

### Functions

```kuza
func factorial<n> >> [
  ?n <= 1 >> [
    return 1;
  ]
  return n * factorial<n - 1>;
];
```

- Parameters are listed in `<...>` and may have defaults
  (`func greet<name = "world"> >> [ ... ]`).
- `view Name<> >> [ ... ]` is a screen function: declared like a function and
  additionally registered as a screen (`__kz.__view`).
- `async func` / `async view` declare async functions explicitly. A `func` or
  `view` that uses async commands or `await` becomes async automatically, so
  existing synchronous programs keep their behavior.
- Lambdas: `(x) -> x * 2`, `(a, b) -> a + b`; they are used in `map`, `filter`,
  `reduce`, event handlers and other commands, and become async when needed.
- `return` returns a value; a function without `return` returns `undefined`.

### Conditions and loops

```kuza
?age >= 18 >> [
  log >> "adult";
] || ?age >= 14 >> [
  log >> "teenager";
] || [
  log >> "child";
]

while<count > 0> >> [
  :count = count - 1;
]

for<:i = 1; i <= 10; i++> >> [
  log >> i;
]

foreach<item : items> >> [
  log >> item;
]

foreach await<item : asyncIterable> >> [
  log >> item;
]

for<:i = 1..10> >> [
  log >> i;
]
```

Comments are `##` and `//` to end of line. Strings are written with `"..."` or
`'...'` and support `{expression}` interpolation; backtick templates are also
supported by the lexer.

### Collections, ranges and pipelines

```kuza
:numbers = [5, 12, 3, 20, 8];
:user = { name: "Ava", age: 17 };
:slice = numbers[1..3];          ## inclusive slice
:range = 1..5;                   ## array of numbers

:result = numbers
  |> filter<(x) -> x > 6>
  |> sort
  |> map<(x) -> x * 2>;
```

`|>` passes the left value as the first argument of the command. `[from..to]`
in an index is an inclusive slice; `from..to` in an expression produces a
range array.

### Tables and SQL-like queries

```kuza
:users = table<id, name, age, city>;
users.add<1, "Ava", 17, "Paris">;
insert into users values <2, "Ben", 22, "Berlin">;
insert into users <{ id: 3, name: "Cara", age: 30, city: "Paris" }>;

:adults = select name, age from users where age >= 18 order by age desc;
update users set city = "Rome" where id = 2;
delete from users where age < 18;
```

A table is an in-memory array of rows with column metadata and methods (`add`,
`where`, `orderBy`, ...). `select`/`update`/`delete` compile to runtime calls;
column names in `where` and values are resolved as fields of the current row.
Tables are not a SQL database: use `tableSave`/`tableLoad` for JSON persistence
or a verified integration such as `better-sqlite3` for SQLite.

### Errors

```kuza
try >> [
  throw >> "something broke";
] catch<e> >> [
  err >> e.message;
];

assert >> <2 + 2 == 4, "math is broken">;
```

### Modules

```kuza
use math;                    ## built-in: math, time, random, text, json
use math as m;
use "./helpers.kuza";        ## local file, relative to the current file
use "./lib/format.kuza";
use "lodash";                ## external package via dynamic import()
```

- Built-in modules are available as `__kz.modules[name]` without file or
  network access.
- A local module is resolved during parsing: the file is read, parsed and its
  statements are included in the program. Resolution is recursive;
  `resolveModule` receives `(specifier, from?)` and may return a string or
  `{ source, filename? }`. Repeated imports and cycles are protected by
  `seenLocalModules`.
- External packages load through `import()` at runtime (`__kz.use`) with
  CommonJS `default` support. In a browser this needs an import map or a
  bundler.

**Direction (not implemented):** isolated local-module scopes with explicit
exports, while keeping current `use "./file.kuza"` programs working.

### Websites and reactive screens

```kuza
:count = 0;

view App<> >> [
  page >> "My site";
  body<"p-8"> >> [
    heading >> <"Count: {count}", "text-3xl font-bold">;
    button >> <"Add one", increase, "rounded bg-orange-500 px-4 py-2">;
  ];
  render;
];

func increase<> >> [
  count = count + 1;
];
```

`view` runs at startup and redraws whenever variables it reads change; the
generator tracks those reads through `stateSet`. Commands `page`, `body`,
`heading`, `para`, `button`, `field`, `card`, `list`, `link`, `image`,
`render` and others build the DOM without a required framework. Async views are
supported; a render error is caught and logged instead of crashing the process.

### Server

```kuza
func home<> >> [
  respond >> <{ ok: true, message: "Hello" }, 200>;
];

func greet<> >> [
  :name = param >> "name";
  :q = query >> "q";
  respond >> <{ name: name, q: q }, 200>;
];

async func loadUser<> >> [
  :body = requestBody;
  :saved = await readFile<"last-user.json">;
  respond >> <{ saved: saved.length > 0, received: body }, 201>;
];

route >> <"GET", "/", home>;
route >> <"GET", "/hello/:name", greet>;
route >> <"POST", "/save", loadUser>;
listen >> 3000;
```

Run with `kuza serve server.kuza`. Request context is stored in
`AsyncLocalStorage`, so concurrent requests never mix `param`, `query`,
`requestBody` and `respond`. Async handlers are supported and their Promises
are awaited by the server runtime. Request bodies are limited to 1 MiB
(otherwise 413); internal handler errors return a generic 500 to the client and
are logged on the server. CORS is enabled with `cors >> "https://example.com";`.

## 4. Type system

### Today

Typing is dynamic, like JavaScript. Values include numbers, strings, booleans,
`null`/`undefined`, arrays, objects, functions, tables and DOM nodes. Commands
`typeof`, `int`, `float`, `str`, `bool`, `isNum`, `isStr`, `isArr`, `isObj`
check and convert values manually. There are no type annotations in `.kuza`
syntax; type errors surface at runtime as exceptions.

Table columns (`table<id, name, age>`) are data metadata, not static typing:
they drive `insert`, `select`, serialization and display, but do not enforce
value types.

TypeScript interoperability is real and separate from the language syntax:
`kuza types` generates conservative `.d.ts` declarations from `.kuza`
functions, and `kuza types --package <name>` analyzes installed package
declarations. Inference falls back to `any` with a diagnostic where it cannot
prove a type. See `docs/typescript.md`.

### Direction (not implemented)

Optional gradual typing that helps humans and tools catch errors before
running without breaking dynamic programs:

- programs without annotations keep compiling and running as today;
- annotations are compiler hints, not mandatory contracts;
- checking does not require a TypeScript runtime: types erase during JS
  generation;
- type diagnostics use the same positions and hints as other errors.

Possible extension points: parameter/return annotations, inference for `:`
variables, diagnostics for clearly invalid operations, and using command
`returns` metadata in `commands.json` for checks. Annotation syntax must fit
the existing `<...>`, `:` and `>>` tokens without ambiguity.

## 5. Scopes and functions

- Every function, `?` block, loop, `catch` and `view` body creates a lexical
  scope. The generator tracks a scope stack and decides whether to emit `let`
  or assign to an existing name.
- Function parameters enter the function scope. Lambda parameters are bound as
  identifiers in the lambda body and are not shadowed by same-named
  zero-argument commands.
- Functions are ordinary JavaScript closures: lambdas and nested functions see
  outer variables. Zero-argument built-in commands (`id`/`uuid`, `now`,
  `today`) defer to local variables and parameters.
- Recursion is supported; functions are exported in `module` mode.

## 6. Asynchrony (implemented)

### Language rules

- Async commands (`wait`, `prompt`, `readFile`, `writeFile`, `httpGet`,
  `httpJson`, `httpPost`, `tableSave`, `tableLoad`, ...) generate `await`.
- `async func` and `async view` are explicit markers. A `func`, `view` or
  lambda that contains an async command or `await` automatically becomes async,
  and its callers are not rewritten: callers use `await` when they need the
  value.
- `await` is an expression operator: `:data = await load<id>;` awaits a
  Promise-returning function or expression. Top-level statements may use async
  commands directly.
- `foreach await<item : source> >> [ ... ]` compiles to `for await` and works
  with real async iterators.
- Awaiting only affects the containing function: a synchronous outer function
  that merely returns a call to an async inner function stays synchronous.

### Promise and cancellation helpers

The `async` command category includes:

- combinators: `all`, `allSettled`, `race`, `any`, `timeout`, `retry`;
- ordered bounded-concurrency helpers: `mapAsync`, `filterAsync`,
  `forEachAsync`, `collectAsync`;
- cancellation and interop: `abortController`, `abortError`, `isAbortError`,
  `promisify`, `callSafely`.

`timeout` rejects slow Promises (with an optional message), `retry` repeats an
operation up to an attempts limit, and `abortController` exposes the standard
`AbortController` signal shape for cooperative cancellation. These are
cooperative helpers: user code must pass `signal` to APIs that accept it.

Tests in `packages/core/tests/async.test.ts` cover explicit and automatic
async functions, async views, `foreach await`, combinators, bounded
concurrency, cancellation helpers, async iterators and server async behavior.

### Limits

- `await` requires the containing function to be async; the generator makes a
  function async automatically when it detects an async command or `await`.
  There is currently no separate static diagnostic for awaiting in an
  unsupported position beyond parse/compile errors.
- `promisify` wraps Node-style `(error, value)` callbacks; arbitrary callback
  shapes are not auto-converted.
- Cancellation is cooperative; helpers create and recognize `AbortError`, they
  do not forcibly cancel pending JavaScript Promises.
- Browser targets still need bundler/import-map support for `use "pkg"` as
  described above.

## 7. Extensibility: commands and `kuza.config.js`

`commands.json` is the single source of truth for commands. Each entry has
`id`, `name`, `aliases`, `category`, `args` (`none` / `single` / `list` /
`block`), `params`, `min`/`max`, `description`, `example`, `codegen` and
`returns`. `npm run generate` produces:

- `packages/core/src/commands.generated.ts` for the compiler;
- `docs/commands.md`;
- VS Code highlighting, snippets and `language-configuration`.

There are currently **202 commands in 18 categories**, **14 structures** and
**20 keywords**. Generated official documentation is English-only through
`packages/cli/templates/docs-en.json`; raw Russian metadata in
`commands.json` is translated by that overlay at generation time.

Project plugins (`kuza.config.js`) can:

- register commands through `defineCommand` (names and aliases must be free);
- add hooks `onCompile`, `onBuild`, `onRun`.

Rules: user commands must not override built-ins without an explicit
compatibility decision; code generation must stay deterministic; compile hooks
are applied once for `kuza run`/`kuza serve` and are respected by
`compileCheck`.

## 8. What makes Kuza distinctive

1. **Commands as syntax.** `>>`, `<...>`, `? ... >> [ ] || [ ]` make short
   programs declarative and readable.
2. **Tables and SQL-like queries inside one language.** `table`, `insert`,
   `select`, `update`, `delete` work on ordinary arrays of rows, while
   `tableSave`/`tableLoad` add JSON persistence without an external database.
3. **Reactive screens without a framework.** `view` plus site commands redraw
   automatically when read variables change; Tailwind classes pass directly
   to commands. The mobile target extends this to an installable PWA shell
   with a Web App Manifest and service worker.
4. **One file, three environments.** Script (`kuza run`), website
   (`kuza build`, `dist/index.html`) and server (`kuza serve`) share one
   compiler and runtime; `module` mode embeds functions in React/Vue/Node.
5. **Host integration.** `emit`, `onEvent`, `hostCall`, `hostValue` bridge Kuza
   and an outer app through `globalThis`/CustomEvent, and `--lib` builds ES
   modules for JS hosts.
6. **CLI with an optional AI agent.** `kuza ai` is one entry point that answers
   questions or switches to editing mode; `kuza agent` is the explicit
   developer agent with modes, project map/memory, a `kuza check` QA loop and
   `--doctor` diagnostics. The language and CLI work without a key.

## 9. Backward compatibility and versions

- Packages: `kuza-core` (compiler and runtime), `kuza-lang` (CLI),
  `kuza-vscode` (editor extension). Public entry points of `kuza-core` are
  `compile`, `run`, `parse`, `generate`, `defineCommand` and the command
  registry; signatures grow only through optional parameters.
- Versions follow semver. Fixes that do not change syntax or behavior may ship
  as patch/minor within 0.5.x; semantic changes require an explicit decision
  and a README note.
- Publishing to npm and the VS Code Marketplace is a manual owner operation;
  agents and CI must not publish automatically.
- Local sites and docs remain available via `localhost` (`kuza start`,
  `public/docs.html`, `npm run site:serve`). Installing the CLI is separate
  from project creation: `npm install kuza-lang` never scaffolds files, and
  `kuza new` creates a project explicitly.
- Project changes stay reversible: modes `minimal`, `standard`, `full`,
  `integration`, `custom`, `script`; existing files are preserved unless
  `--force`; existing Kuza projects are not overwritten; a monorepo root
  requires `--allow-root`; `kuza remove` removes only the `kuza-lang`
  dependency.

## 10. Quality and invariants

Required checks before release:

```bash
npm run build
npm test
```

- `npm test` runs `kuza-core` and `kuza-lang` tests; build first because tests
  import compiled `dist` output.
- New features and fixes ship with regression tests. Phase 0 coverage lives in
  `packages/core/tests/stabilization.test.ts` and
  `packages/cli/tests/stabilization.test.ts` (nested/cyclic modules, isolated
  `run()`, request-scoped server context, dev-server boundaries, path
  traversal/symlink checks, HTML escaping, clean `dist`, `check`,
  async `compileCheck`, SSRF guard and 413/500 handling).
- Installer/planner tests cover targets, modes, modules, `--dry-run`,
  `--json`, interactive/non-interactive `kuza new`, side-effect-free
  postinstall, mobile PWA output and English-only documentation/site output.
- Security invariants: the dev server serves only `public/` and rejects path
  traversal, symlinks and malformed URLs; generated HTML escapes `</script`;
  the CLI agent does not request local/private addresses and re-validates
  redirects; the server does not reveal internal error details to clients.
- Isolation invariants: `run()` does not mutate global imports and does not
  mix output from parallel runs; server request context is bound per request
  through `AsyncLocalStorage`.

## 11. Roadmap

**Phase 0 - stabilization (done).** Dev-server security, HTML escaping,
`dist` cleanup, `check` filtering, nested modules, isolated `run()`, server
context and limits, agent SSRF protection, documentation consistency and
regression tests.

**Phase 1 - predictable asynchrony (done).** `async func`/`async view`,
explicit `await` expressions, automatic async inference for functions/views
using async commands, `foreach await`, promise combinators, retry/timeout,
bounded concurrency helpers, cancellation helpers and async tests. Async
handlers are supported by `kuza serve`.

**Project planner, integrations and mobile foundation (done in 0.5.x).**
Shared target/mode/module planner used by the CLI, wizard, docs and browser
installer; side-effect-free postinstall; 45 verified integrations (68
candidate, 74 planned; 187 total); English documentation pipeline; installable
PWA mobile target with manifest and service worker. Native mobile packaging
remains future work (Capacitor is `candidate`; React Native/Expo and Flutter
are `planned`).

**Phase 2 - modules and types (future).**
- Isolated local-module scopes and explicit exports without breaking current
  textual inclusion.
- Optional type annotations and basic inference/checks for functions and
  commands.
- Semantic warnings in `kuza check` (unused variables, unknown table fields,
  etc.) while keeping backward compatibility.

**Phase 3 - ecosystem (future).**
- Standardize the plugin format and command publishing.
- Extend integration commands and server capabilities (middleware, validation,
  static files) within the existing command syntax.
- Keep docs, local docs, landing page and `commands.json` synchronized
  automatically where practical.

## 12. Integrations and installation

### Integration statuses

An integration is described by one contract
(`packages/cli/src/integrations`):

- `verified` - implemented with example files, dependencies, documented
  limits and a test against the real package. Only `verified` entries can be
  installed by `kuza integrate`.
- `candidate` - the approach is understood, but no real adapter/tests exist
  yet.
- `planned` - roadmap direction; compatibility is not promised.

Status changes only with a real test; "the package installed" is not proof of
compatibility. Current counts: **45 verified / 68 candidate / 74 planned (187
total)**, with generated English guides in `docs/integrations/`.

### Integration paths

1. **Direct ESM import** (`use "pkg"`): synchronous APIs are called natively;
   async APIs are awaited inside async functions/views. The runtime unwraps a
   CommonJS/default export when `default` covers the named API (`dayjs`,
   React, Express) and otherwise exposes the namespace (`zod`, `node:path`).
2. **Compile to an ES module** (`kuza build file.kuza --lib`): top-level
   `func`/`async func` declarations are exported and imported by
   React/Vue/Node/Express. TypeScript declarations can be generated with
   `kuza types`.
3. **HTTP + JSON** (`kuza serve`): the verified cross-language boundary for
   mobile clients and Python/.NET/Java/Go services. Kubernetes-style native
   bindings are not promised.

Third-party libraries are not rewritten: an integration is an adapter,
configuration and example over the original package so upstream updates stay
compatible. Third-party adapters use the Adapter SDK (`docs/adapters.md`).

### Async APIs in integrations

With `async func`/`async view`, `await`, and automatic async inference, async
packages (`axios` is verified; others remain candidates until real tests) can
be called inside Kuza. Sweet spots that still need verification are server
frameworks and database drivers whose APIs are callback/stream-heavy; they
remain `candidate`/`planned` until tested.

### Smart installation

`detect.ts` detects projects from real signals (manifests, dependencies,
sources, workspace files), not from `.git` or `README`. `project-plan.ts` is a
pure shared planner for targets (`frontend`, `backend`, `mobile`, `fullstack`,
`custom`), install modes and modules; the CLI, interactive wizard, generated
docs and browser installer all use it. `scaffold.ts` applies the plan, never
overwrites existing files without `--force`, preserves existing Kuza projects
and refuses a monorepo root without `--allow-root`.

`postinstall.mjs` is side-effect-free: it prints guidance only, stays quiet
for global installs and is disabled with `KUZA_NO_POSTINSTALL=1`. Project
creation is always explicit through `kuza new`.
