# Kuza 6 API

The public compiler entry point is `kuza-core`. Its documented exports include
`compile`, `compileOrThrow`, `run`, `parse`, `tokenize`, `generate` and
`defineCommand`. Import from the package root. Files under `dist/` are private
implementation details.

Use `compile` when diagnostics should be returned as data. Use
`compileOrThrow` when a failed compilation should throw. `run` returns an
asynchronous result with output and an optional error.

Kuza follows semantic versioning for the public API. Breaking changes to
documented signatures or behavior require a major version. Generated internal
JavaScript and private runtime helpers may change between releases. Pin a
version when relying on their exact output.

Run `npm test` for compiler and integration regression tests.
`npm run verify:large` measures compilation of a synthetic source with 2,000
functions. It provides a local baseline and does not replace application
profiling.
