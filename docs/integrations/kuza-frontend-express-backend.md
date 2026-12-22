# Kuza frontend with an Express backend

**Scenario:** Kuza builds the page into `dist/`, Express serves static files and
the JSON API, and calculations live in Kuza functions.

**Status:** `verified` - tested with Express 5.3.0 on Kuza 0.5.x. See
[express.md](express.md).

## Architecture

```text
main.kuza ------------------ kuza build ------> dist/index.html --+
                                                                    +-> Express (server.mjs)
kuza/logic/pricing.kuza ---- build --lib ----> pricing.js --------+
                                                                    GET /api/price/:cents
                                                                    GET /  -> dist/index.html
```

- Kuza owns the page and pure functions.
- Express owns HTTP routing, static files and status codes.
- Kuza functions know nothing about Express and can be reused in React or
  Node.js.

## 1. Create a project

Use the frontend target for an empty folder:

```bash
npx kuza new shop --target frontend
cd shop
npm install
npx kuza integrate express
npm install
```

If you are already inside an empty folder, `npx kuza new . --target frontend`
works the same way. `kuza integrate express` adds
`kuza/integrations/express/pricing.kuza` and `server.mjs`, adds the `express`
dependency and the `kuza:express` build script, and never overwrites existing
files.

## 2. Build the functions and page

```bash
npm run kuza:express     # pricing.kuza -> pricing.js
npx kuza build           # main.kuza -> dist/
```

## 3. Start the server

```bash
node kuza/integrations/express/server.mjs
# Kuza + Express on http://localhost:3000
```

Verify:

```bash
curl http://localhost:3000/api/price/1900
# {"cents":1900,"label":"$19.00"}

curl -i http://localhost:3000/
# 200, HTML from dist/
```

## 4. Add your own routes

```js
// server.mjs
import { pricingLabel } from "./pricing.js";

app.get("/api/plans/:plan/:cents", (req, res) => {
  const cents = Number(req.params.cents);
  if (!Number.isFinite(cents)) return res.status(400).json({ error: "invalid cents" });
  res.json({ label: pricingLabel(req.params.plan, cents) });
});
```

```kuza
// pricing.kuza
func pricingLabel<plan, cents> >> [
  :value = cents / 100;
  return plan + ": $" + value.toFixed<2>;
]
```

Rerun `npm run kuza:express` after changing `.kuza` files. Async Kuza functions
can also be imported and awaited from Express handlers; they return Promises.

## 5. Production

```bash
npm run kuza:express
npx kuza build
PORT=8080 node kuza/integrations/express/server.mjs
```

`dist/` is served statically and the API returns JSON. Add a reverse proxy
(nginx, Caddy) in front of Express for TLS, compression and caching.

## Limitations

- Do not run `kuza serve` and Express on the same port; choose one HTTP layer.
- The generated server is a starting point, not a complete application router.
- Express handlers may be async, and Kuza functions may be sync or async; make
  sure imported async functions are awaited.
- Express 4 was not tested.
- Streaming and WebSocket handlers remain plain JavaScript.

## Troubleshooting

**404 on `/`** - `dist/` is missing or the server was started from another
folder. Run `npx kuza build` from the project root.

**`Cannot find module './pricing.js'`** - run `npm run kuza:express` first.

**`EADDRINUSE`** - change `PORT`.

## Related

- [Express + Kuza](express.md)
- [Shared data contracts](shared-data-contracts.md)
- [Integration catalog](README.md)

## Runnable example

The generated Express server with Kuza functions and static files is checked by
`packages/cli/tests/integrations.test.ts` (`kuza integrate express`).
