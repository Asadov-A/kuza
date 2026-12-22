# Vue frontend with a Kuza backend

**Scenario:** a Vue application calls an HTTP API written in Kuza
(`kuza serve`) using a JSON contract.

**Status:** the Kuza backend (`route`/`respond`/`listen`) is verified. The Vue
integration is also `verified` with Vue 3.5.48 (see [vue.md](vue.md)): it
verifies Kuza logic modules and Vue's reactivity API. It does **not** provide a
Vue single-file-component (`.vue`) template compiler; those still use Vue's own
build tooling.

## What is verified

| Part | Status |
| --- | --- |
| Kuza `serve`, `route`, `respond`, `param`, `query` | Verified by CLI/server tests |
| JSON contract Kuza -> client | Verified over HTTP |
| Vue reactivity + Kuza logic module | Verified with `vue@3.5.48` (`kuza integrate vue`) |
| Vue SSR client calling a Kuza API | Tested in the monorepo example (`web-vue`) |
| Vue single-file components with an imported Kuza module | Requires a Vue build tool; not tested by this integration |

## 1. Kuza backend

`server.kuza`:

```kuza
func listPlans<> >> [
  respond >> <{
    plans: [
      { id: "basic", price: 900 },
      { id: "pro", price: 1900 }
    ]
  }, 200>;
];

func planById<> >> [
  :id = param >> "id";
  respond >> <{ id: id, price: 1900 }, 200>;
];

route >> <"GET", "/api/plans", listPlans>;
route >> <"GET", "/api/plans/:id", planById>;
listen >> 3000;
```

Create a backend project and run it:

```bash
npx kuza new plans-api --target backend
cd plans-api
npm install
npx kuza serve server.kuza
```

Check it:

```bash
curl http://localhost:3000/api/plans
curl http://localhost:3000/api/plans/pro
```

CORS for a separate frontend origin:

```kuza
cors >> "http://localhost:5173";
```

## 2. Vue client over HTTP

`src/api/plans.js`:

```js
const BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:3000";

export async function fetchPlans() {
  const res = await fetch(`${BASE}/api/plans`);
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}
```

`src/components/Plans.vue`:

```vue
<script setup>
import { ref, onMounted } from "vue";
import { fetchPlans } from "../api/plans.js";

const plans = ref([]);
const error = ref("");

onMounted(async () => {
  try {
    plans.value = (await fetchPlans()).plans;
  } catch (e) {
    error.value = e.message;
  }
});
</script>

<template>
  <p v-if="error">Error: {{ error }}</p>
  <ul v-else>
    <li v-for="plan in plans" :key="plan.id">{{ plan.id }} - {{ plan.price }}</li>
  </ul>
</template>
```

## 3. Alternative: Kuza functions inside Vue

The verified Vue integration uses the same `build --lib` idea as React:

```bash
npx kuza integrate vue      # adds kuza/integrations/vue/vue.kuza
npm install
npx kuza run kuza/integrations/vue/vue.kuza
```

For your own logic module:

```bash
npx kuza build kuza/logic/pricing.kuza --lib
```

```js
// src/logic/pricing.js
import { formatPrice } from "../../kuza/logic/pricing.js";
export { formatPrice };
```

Import the compiled functions in Vue components or composables. The verified
scope is Kuza logic + Vue reactivity (`vue.reactive`, `vue.isReactive`); a `.vue`
template compiler is not part of the adapter. If your Vue build pipeline needs
help importing generated `.js` files, adjust its resolve settings or wrap the
module as above.

## Limitations

- Vue single-file components still need Vue's build tool; Kuza does not compile
  `.vue` templates.
- Vue 2 is not covered; the verified version is 3.5.48.
- Kuza async handlers are supported (`async func` + `await`), but a server is
  still a Kuza program, not a Vue server runtime.
- No automatic TypeScript type generation for API responses; see
  [docs/typescript.md](../typescript.md).
- Configure `cors` explicitly when the frontend runs on another origin.

## Troubleshooting

**CORS error in the browser** - add `cors >> "<origin>";` to `server.kuza`.

**`Failed to fetch`** - the server is not running or uses a different port.
Check with `curl` and `VITE_API_BASE`.

**404 on `/api/...`** - the route is declared after `listen` or the path has a
typo; `route` declarations must run before `listen`.

**Empty JSON response** - the handler did not call `respond`.

## Related

- [Vue + Kuza](vue.md)
- [Kuza frontend + Express backend](kuza-frontend-express-backend.md)
- [Shared data contracts](shared-data-contracts.md)
- [Integration catalog](README.md)

## Runnable example

A Vue 3 SSR client against the Kuza backend lives in
`examples/monorepo-shared-contract/apps/web-vue` and is checked by
`packages/cli/tests/ecosystem.test.ts`.
