# Using Kuza inside an existing React project

**Scenario:** you already have a React application (Vite, Next.js, CRA or a
custom build) and want to use Kuza for part of the logic without rewriting your
components.

**Status:** verified with React 19.3.1 (see [react.md](react.md)). Your
project's specific bundler (Vite/Next/Webpack) is not tested by the integration
suite; check that importing the generated `.js` module works in your setup.

## 1. Add Kuza to the project

```bash
npx kuza new . --mode minimal   # package.json + kuza-lang only, no starter files
npm install
```

`minimal` does not create pages, docs or scripts and does not touch existing
files. If you also want the verified React example:

```bash
npx kuza integrate react
npm install
```

## 2. Write a Kuza function

`kuza/logic/pricing.kuza`:

```kuza
func formatPrice<cents> >> [
  :value = cents / 100;
  return "$" + value.toFixed<2>;
]

func discount<price, percent> >> [
  :factor = 1 - percent / 100;
  return price * factor;
]
```

Rules:

- Only `func` declarations are exported, so keep logic in functions.
- Functions can be synchronous or async; an async function returns a Promise.
  Keep pure calculation functions synchronous when components call them during
  render.
- Use `return` when a result is needed.

## 3. Build an ES module

```bash
npx kuza build kuza/logic/pricing.kuza --lib
# writes kuza/logic/pricing.js with `export function formatPrice ...`
```

Add a script so the module stays current:

```json
{
  "scripts": {
    "kuza:build": "kuza build kuza/logic/pricing.kuza --lib"
  }
}
```

## 4. Import it in React

```jsx
import { formatPrice } from "./kuza/logic/pricing.js";

export function Price({ cents }) {
  return <span className="price">{formatPrice(cents)}</span>;
}
```

## 5. Verify

- Open the component in the browser and compare the result with the previous
  implementation.
- Run your existing component tests.
- Remove the old JS implementation only after both checks pass.

## Important notes

- **Do not mix `view` and React.** A Kuza `view` is a Kuza page, not a React
  component. Import functions into React.
- **Bundler.** Vite/Webpack usually consume the generated `.js` module. If your
  project expects `.mjs`, adjust the import or configure the extension.
- **Types.** `npx kuza types kuza/logic/pricing.kuza --out dist/types` generates
  conservative `.d.ts` declarations (`Promise<...>` for async functions). See
  [docs/typescript.md](../typescript.md) for details. `npx kuza types --package
  <name>` analyzes an installed package's declarations.
- **Next.js.** Server/client boundaries have not been verified. Start with a
  client component and pure functions.

## Limitations

- Verified with React 19.3.1 + Node.js import + `react-dom/server` (SSR).
- React 18 and specific bundlers require separate verification.
- Async Kuza functions return Promises and cannot be called synchronously; use
  `await`, `.then` or a wrapper.

## Related

- [React + Kuza](react.md)
- [Shared data contracts](shared-data-contracts.md)
- [Integration catalog](README.md)

## Runnable example

The React SSR client against the Kuza backend lives in
`examples/monorepo-shared-contract/apps/web-react` and is checked by
`packages/cli/tests/ecosystem.test.ts`.
