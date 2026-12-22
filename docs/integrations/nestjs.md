# NestJS + Kuza

**Status:** `verified` | **Package:** `@nestjs/core` | **Tested with:** `12.7.4` | **Category:** `backend`

Dependency range added by the adapter: `@nestjs/core`: `^12.0.0`.

Call compiled Kuza functions from NestJS controllers and providers.

## Install

```bash
npx kuza integrate nestjs
npm install
```

`kuza integrate nestjs` adds the files below and updates `package.json` without overwriting existing files. To install the package manually: `npm install @nestjs/core`.

## Files generated

- `kuza/integrations/nestjs/pricing.kuza`

Scripts added to `package.json`:

- `kuza:nestjs`: `kuza build kuza/integrations/nestjs/pricing.kuza --lib`

## Quick start

```bash
npm run kuza:nestjs
```

Import double from kuza/integrations/nestjs/pricing.js in a controller or provider.

## Generated example

`kuza/integrations/nestjs/pricing.kuza`:

```kuza
func double<n> >> [ return n * 2; ]
```

## Limits and notes

- Verified with a NestJS 12 HTTP controller. Configure the host application and compile Kuza before starting it.

- Tested against `@nestjs/core@12.7.4`. Other major versions require separate verification.

## Verification

- `nestjs` is in the verified catalogue, so `kuza integrations --status verified` lists it and `kuza integrate nestjs` accepts it.
- Candidate and planned entries are refused by `kuza integrate` until they have a real adapter and end-to-end tests.
- The test suite in `packages/cli/tests/integrations.test.ts` compiles every generated file and runs runtime checks with the real packages for the covered set.

Back to the [integration catalog](README.md).
