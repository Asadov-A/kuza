# Kuza Adapter SDK

**Status:** official mechanism for third-party integrations, implemented in
`packages/core/src/adapter.ts` and `packages/cli/src/adapters.ts`. An adapter is
declared explicitly; it is not a catalogue integration.

## Why adapters exist

`kuza integrate` installs only verified catalogue integrations (real tests with
the real package). A third-party project can still plug in its own solution by
declaring an adapter:

- declare an adapter as a plain JSON or ESM module;
- describe metadata: package name/version, Kuza range, compatibility level,
  files and `setup` hooks;
- apply it with `kuza adapters --apply <id>` (never overwriting existing files
  without `--force`);
- validate compatibility with `checkAdapterCompatibility` or the CLI.

The Kuza core is not modified: an adapter is a separate module with its own
validation.

## Compatibility levels

`kuza-core` exports `COMPATIBILITY_LEVELS`:

- `native` - built into Kuza (core language capabilities).
- `verified` - verified by a test against a real package version (same meaning
  as `verified` in the integration catalogue).
- `official-adapter` - third-party adapter validated through the SDK, but not a
  catalogue integration.
- `partial` - partially compatible; full functionality is not guaranteed.
- `experimental` - experimental; may change without notice.
- `planned` - roadmap target; nothing has been verified.

Catalogue statuses map as follows: `verified` -> `verified`,
`candidate` -> `experimental`, `planned` -> `planned`. `kuza integrate` accepts
only `verified` catalogue entries.

## Adapter object

```ts
import { defineAdapter, validateAdapter, checkAdapterCompatibility } from "kuza-core";

const adapter = defineAdapter({
  apiVersion: 1,
  id: "acme-forms",
  name: "Acme Forms",
  version: "1.2.3",
  package: { name: "acme-forms", range: "^2.0.0", testedWith: "2.4.0" },
  compatibility: { level: "official-adapter", kuza: "^0.5.0" },
  files: [{ path: "kuza/integrations/acme-forms/demo.kuza", content: "use \"acme-forms\";\n" }],
  docs: "docs/integrations/acme-forms.md",
});

validateAdapter(adapter); // { valid: true, errors: [], warnings: [], adapter }
checkAdapterCompatibility(adapter, { kuzaVersion: "0.5.8", nodeVersion: "22.1.0" });
```

Validation rules (`validateAdapter`):

- `apiVersion` must be `1`; `id` must match `[a-z0-9][a-z0-9-]*`; `version`
  must be valid semver; `compatibility.level` must be one of
  `COMPATIBILITY_LEVELS`;
- `compatibility.kuza` must be a valid semver range;
- file paths must not be absolute, contain `..`, or escape the project;
- `files` is an array of `{ path, content }` or a function receiving
  `AdapterContext`;
- hooks: only `hooks.setup`.

## Discovery

Adapters are discovered from explicit sources (Kuza does not scan arbitrary
`node_modules` directories):

1. `package.json` -> `"kuza": { "adapters": ["path-or-dir"] }`;
2. files `kuza.adapters.json`, `kuza.adapters.mjs`, `kuza.adapters.js`;
3. directories `adapters/` and `kuza/adapters/` (files `*.adapter.json`,
   `*.adapter.mjs`, `*.adapter.js`);
4. environment variable `KUZA_ADAPTERS` (paths separated by `;`/`:` on Windows
   or `,`).

Additional deterministic discovery without scanning all of `node_modules`:

- simple glob patterns in declared paths (`adapters/*.adapter.json`);
- explicitly named npm packages (`"adapters": ["my-adapter-pkg"]`): only their
  `package.json` -> `kuza.adapters`/`kuza.adapter` is read, then the declared
  files.

A JSON adapter is an object. An ESM adapter uses `export default {...}` or
`export const adapters = [...]` / `export const adapter = {...}`.

## Lifecycle

The order is fixed (`ADAPTER_LIFECYCLE` in `packages/cli/src/adapters.ts` and in
`kuza adapters --json`):

1. **discover** - explicit configuration/environment sources;
2. **validate** - Adapter SDK contract (`validateAdapter`);
3. **compatibility** - Kuza version, Node version, runtime capabilities;
4. **dependencies** - adapter package declared/installed and version in range;
5. **conflicts** - duplicate ids and identical file paths with different
   content;
6. **apply-files** - write files (never overwrite without `--force`);
7. **setup-hook** - run `hooks.setup` only after files are written successfully.

`kuza adapters` diagnostics show all steps at once. `--apply` refuses to run
when there are conflicts, while dependency problems are reported as warnings
(adapter files may be self-contained).

## CLI

```bash
kuza adapters                 # list discovered adapters
kuza adapters --json          # machine-readable output
kuza adapters --apply acme-forms [--dry-run] [--force]
kuza adapters --dir <folder>
```

- `--apply <id>` applies an adapter: writes `files` (never overwriting without
  `--force`) and calls `hooks.setup`.
- `--dry-run` prints the plan without writing files.
- An incompatible adapter makes `--apply` exit with code 1; `kuza adapters
  --json` exits with code 0 because it is a diagnostic report.

## API (TypeScript)

From `kuza-core`:

- `defineAdapter`, `validateAdapter`, `checkAdapterCompatibility`,
  `createAdapterContext`;
- types `KuzaAdapter`, `AdapterContext`, `AdapterCompatibilityReport`,
  `AdapterIssue`, `AdapterValidationResult`.

`checkAdapterCompatibility(adapter, { kuzaVersion, nodeVersion, runtime })`
checks the Kuza range, Node version and listed runtime features. Browser
adapters receive a warning (`compatibility.browser`), not an error.

## What Kuza does not do

- It does not scan `node_modules` for adapters.
- It does not publish adapters or install third-party packages as catalogue
  integrations.
- It does not modify adapter files without an explicit `--apply`/`--force`.

## Related

- Integration catalogue: [docs/integrations/README.md](integrations/README.md)
- Integration generators and adapter examples from the CLI: `kuza integrations`
- CLI reference: `kuza docs` (`public/docs.html`) or [docs/commands.md](commands.md)
