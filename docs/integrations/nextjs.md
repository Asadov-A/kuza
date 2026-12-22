# Next.js + Kuza

**Status:** `verified` | **Package:** `next` | **Tested with:** `16.5.3` | **Category:** `frontend`

Dependency range added by the adapter: `next`: `^16.0.0`.

Import compiled Kuza functions into Next.js server components.

## Install

```bash
npx kuza integrate nextjs
npm install
```

`kuza integrate nextjs` adds the files below and updates `package.json` without overwriting existing files. To install the package manually: `npm install next`.

## Files generated

- `kuza/integrations/nextjs/pricing.kuza`

Scripts added to `package.json`:

- `kuza:nextjs`: `kuza build kuza/integrations/nextjs/pricing.kuza --lib`

## Quick start

```bash
npm run kuza:nextjs
```

Import double from kuza/integrations/nextjs/pricing.js in a server component.

## Generated example

`kuza/integrations/nextjs/pricing.kuza`:

```kuza
func double<n> >> [ return n * 2; ]
```

## Limits and notes

- Verified with a Next.js 16 production build. Client components and automatic compilation are not covered.

- Tested against `next@16.5.3`. Other major versions require separate verification.

## Verification

- `nextjs` is in the verified catalogue, so `kuza integrations --status verified` lists it and `kuza integrate nextjs` accepts it.
- Candidate and planned entries are refused by `kuza integrate` until they have a real adapter and end-to-end tests.
- The test suite in `packages/cli/tests/integrations.test.ts` compiles every generated file and runs runtime checks with the real packages for the covered set.

Back to the [integration catalog](README.md).
