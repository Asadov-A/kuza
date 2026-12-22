# TypeScript and declarations

Kuza is dynamically typed like JavaScript and has no TypeScript-style type
annotation syntax. It interoperates with TypeScript projects by generating
`.d.ts` declarations from `.kuza` functions and by analyzing installed
package type declarations. These are real CLI features backed by
`kuza-core` APIs and tests.

## Generate declarations for a Kuza file

```bash
npx kuza types main.kuza --out dist/types
npx kuza types main.kuza --stdout
npx kuza types main.kuza --json
```

- Without `--out`, the output is written next to the source:
  `logic.kuza` -> `logic.d.ts`.
- `--out <dir>` writes `<dir>/logic.d.ts`.
- `--stdout` prints the declaration text without writing a file.
- `--json` prints `{ ok, file, declarations, diagnostics, code? }`.

Generated declarations are inferred conservatively from the compiled AST and
values:

```kuza
func add<a, b> >> [
  return a + b;
];

async func load<id> >> [
  wait >> 1;
  return "user:" + id;
];

func wrap<x> >> [
  return (y) -> x + y;
];
```

For example, `add` is declared with `any` parameters, `load` returns
`Promise<string>`, and a function whose return type cannot be inferred stays
`any` with a diagnostic explaining what was not inferred. When a Kuza function
calls another async function or uses async commands/`await`, the generated
declaration returns a `Promise<...>`. Interfaces are generated as types for
returned object literals, arrays and booleans where inference is clear.

## Build a JS module for TypeScript or JS hosts

```bash
npx kuza build logic.kuza --lib
```

This writes `logic.js` with `export function ...` for top-level `func`
declarations. Import it from TypeScript or JavaScript:

```ts
import { add } from "./logic.js";

const total: number = add(2, 3);
```

For typed imports, generate declarations next to the built module:

```bash
npx kuza build logic.kuza --lib
npx kuza types logic.kuza --out .
```

`kuza build --lib` does not generate `.d.ts` automatically; run `kuza types`
explicitly (for example in a package script).

## Analyze an installed package's types

```bash
npx kuza types --package zod
npx kuza types --package zod --json
```

`--package <name>` resolves the package from the current project (or `--dir`),
looks for its type entry through `package.json` (`types`, `typings`, `exports`
conditions and related fields), analyzes the `.d.ts` file and reports:

- which entry was resolved and what was tried;
- export count and export signatures;
- declared language features: generics, unions, intersections, mapped,
  conditional and template-literal types, optional properties, index
  signatures, call signatures, overloads, module declarations and re-exports;
- declaration validation diagnostics;
- an exit code of 1 when type declarations are unavailable or contain analysis
  errors (the JSON report is still printed).

This is a source-level declaration analyzer, not the TypeScript compiler: it
does not type-check your application or execute `tsc`.

## Where declarations are used

- Verified frontend integrations (`react`, `vue`, `zustand`, `rxjs`, `ramda`,
  `lodash`, etc.) expose their real packages; use `kuza types --package <name>`
  to inspect their declarations.
- Test coverage for declaration generation, `parse`, object/array inference,
  async inference and `.d.ts` analysis lives in
  `packages/core/tests/typescript.test.ts`.
- Editor integration (VS Code) uses generated TS declarations only as normal
  project files; the `.kuza` language server itself does not type-check
  TypeScript types.

## Current limits

- No type annotations in `.kuza` syntax; inference falls back to `any` when it
  cannot prove a type, with a diagnostic.
- No automatic `.d.ts` emission during `kuza build`.
- `kuza types` does not generate TypeScript from commands or JSON schemas, and
  no OpenAPI/TypeScript codegen exists for HTTP contracts (see
  [integrations/shared-data-contracts.md](integrations/shared-data-contracts.md)).
- `--package` analysis covers bundled/installed `.d.ts` sources; packages
  without declarations require separate `@types` packages or manual typing.
- Kuza does not run `tsc`; use TypeScript in your host project for full
  type-checking.

## Related

- [Command reference](commands.md)
- [Design and semantics](../KUZA_LANGUAGE_DESIGN.md)
- Local reference with command search: `kuza docs` (creates
  `public/docs.html` if missing and opens it), or `npm run site:serve` for the
  full site including `/docs.html`.
