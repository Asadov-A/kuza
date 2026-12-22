# Monorepo: shared contract, Kuza backend, React/Vue/mobile

A runnable example where one Kuza contract is shared by a Kuza backend, React
SSR frontend, Vue SSR frontend and a mobile-like client.

## Structure

```text
packages/contracts/src/pricing.kuza   shared contract (normalizeCents, formatPrice)
apps/api/server.kuza                  Kuza HTTP API (/api/price/:cents)
apps/web-react/render.mjs             React 19 SSR client
apps/web-vue/render.mjs               Vue 3 SSR client
apps/mobile/client.mjs                mobile-like client (simulation, not a device)
```

## Setup

From the Kuza monorepo root:

```bash
npm install
node packages/cli/dist/index.js build examples/monorepo-shared-contract/packages/contracts/src/pricing.kuza --lib
```

Or inside the example (when `kuza` is available in `PATH`):

```bash
npm run build:contract
```

## Run

Terminal 1 - API:

```bash
PORT=3000 node packages/cli/dist/index.js serve examples/monorepo-shared-contract/apps/api/server.kuza
```

Terminal 2 (from the example directory):

```bash
API_URL=http://127.0.0.1:3000 node apps/web-react/render.mjs
API_URL=http://127.0.0.1:3000 node apps/web-vue/render.mjs
API_URL=http://127.0.0.1:3000 node apps/mobile/client.mjs
```

Windows PowerShell:

```powershell
$env:PORT="3000"; node ..\..\packages\cli\dist\index.js serve apps\api\server.kuza
$env:API_URL="http://127.0.0.1:3000"; node apps\web-react\render.mjs
```

## Verify

```bash
npx vitest run packages/cli/tests/ecosystem.test.ts
```

The automated test builds the contract, starts the Kuza server on a free port,
checks `/api/price/1900`, runs the React/Vue/mobile clients and compares their
output.

## Limitations

- The mobile client is a Node.js script using HTTP/JSON, **not** a device or
  emulator test.
- React and Vue render on the server (`renderToStaticMarkup` /
  `renderToString`); browser hydration is not tested.
- Each frontend parses the API response itself; shared types are not generated
  automatically from the Kuza contract.
