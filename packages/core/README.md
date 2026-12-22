# kuza-core

Compiler and runtime for the **Kuza** language. This package does not provide
the `kuza` terminal command; use `kuza-lang` for that. Use `kuza-core` when you
want to embed Kuza compilation or execution in a Node.js service, React app,
editor, generator or test suite.

```bash
npm install kuza-core
```

## What it provides

- Lexer, parser and JavaScript generator: `:x = 5;`, `log >> x;`,
  `? ... >> [ ... ] || [ ... ]`, `while`, `for`, `foreach`, `func`, `async func`,
  `await`, `view`, tables (`table<...>`) and SQL-like
  `select ... from ... where ...`.
- 202 built-in commands in 18 categories from `commands.json` (14 structures,
  20 keywords) as the single source of truth for the compiler, documentation,
  highlighting and snippets.
- Runtime `__kz`: output, text/array/object helpers, files, HTTP, DOM,
  `localStorage`, timers, async combinators, cancellation, backend routing and
  module loading.
- Reactive `view` screens: variables read by a view trigger automatic redraws
  when reassigned.
- Command extension through `defineCommand`, used by CLI plugins.
- TypeScript interop: `generateDeclarations`, `analyzeDts`,
  `diagnoseTypesEntry` and `validateDeclarations`.

## Example

```kuza
:name = "world";
log >> "Hello, {name}!";

:users = table<id, name, age>;
users.add<1, "Ava", 17>;
users.add<2, "Ben", 22>;

:adults = select name from users where age >= 18 order by name;
table >> adults;
```

A screen for a website:

```kuza
:count = 0;

view App<> >> [
  body<"p-8"> >> [
    heading >> <"Count: {count}", "text-2xl font-bold">;
    button >> <"Add one", increase, "rounded bg-orange-500 px-4 py-2">;
  ];
  render;
];

func increase<> >> [
  count = count + 1; // the screen updates automatically
];
```

Async functions are supported explicitly or automatically when a function uses
async commands or `await`:

```kuza
async func load<id> >> [
  :response = await fetchJson<"https://example.com/" + id>;
  return response;
];

func main<> >> [
  :data = await load<"42">;
  log >> data;
];
```

## API

```js
import { compile, compileOrThrow, run, parse, generate, tokenize } from "kuza-core";

const compiled = compile('log >> "hello";');
console.log(compiled.ok, compiled.code, compiled.errors);

const result = await run(":nums = [1, 2, 3];\nlog >> sum >> nums;");
console.log(result.output); // [{ type: "log", message: "6" }]
```

Main exports:

- `compile`, `compileOrThrow`, `run`, `parse`, `generate`, `tokenize`;
- `formatDiagnostic`, `KuzaError`, `toDiagnostic`;
- `COMMANDS`, `CATEGORIES`, `KEYWORDS`, `STRUCTURES`, `allCommandNames`,
  `findCommand`, `defineCommand`;
- `generateDeclarations`, `analyzeDts`, `diagnoseTypesEntry`,
  `validateDeclarations`;
- `NAME`, `EXT`, `FILE_EXT`, `VERSION`, `TAGLINE`, `COLORS`.

`compile` accepts options such as `mode`, `includeRuntime`, `standalone`,
`filename` and `resolveModule`. `run` executes the compiled program in Node.js
and returns `{ ok, output, error }`.

## Custom commands

```js
import { defineCommand } from "kuza-core";

defineCommand({
  id: "shout",
  name: "shout",
  aliases: [],
  category: "output",
  args: "single",
  params: ["text"],
  description: "Print text in upper case",
  example: 'shout >> "hello";',
  codegen: "console.log(String({0}).toUpperCase())",
});
```

`{0}`, `{1}` and so on are replaced with arguments; `{rest}` inserts all
arguments separated by commas. Conflicting names and aliases are rejected.

## Development

```bash
npm run generate   # regenerate commands.generated.ts, docs/commands.md and VS Code artifacts
npm run build      # generate + tsc
npm test           # build + vitest
```

Add a new command to `commands.json`, then run `npm run generate`. Do not edit
`commands.generated.ts` by hand. User-facing generated documentation and editor
descriptions are English, using the shared overlay in
`packages/cli/templates/docs-en.json`.

License: MIT.
