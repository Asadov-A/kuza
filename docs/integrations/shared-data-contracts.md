# Shared data contracts

**Scenario:** a Kuza backend, a frontend (React/Vue/mobile) and other services
exchange the same data, and the contract must not drift silently.

**Status:** HTTP + JSON is a verified part of Kuza. Automatic OpenAPI or
TypeScript generation from Kuza is **not implemented** (tracked as `planned`).
The process below is manual but explicit.

## Principles

1. **One source of truth** for the data shape.
2. **Validate at the boundary** on the server before using data.
3. **An explicit contract version** so client and server do not diverge
   silently.
4. **Identical field names** across languages.

## Option 1: JSON contract + Zod on the server

Describe the shape with a Zod schema in `.kuza` and use it in the handler:

```kuza
use "zod";

:itemSchema = zod.object<{
  title: zod.string<>.min<1>,
  price: zod.number<>.int<>.min<0>
}>;

func createItem<> >> [
  :body = requestBody;
  :checked = itemSchema.safeParse<body>;
  ?checked.success >> [
    respond >> <{ item: checked.data }, 201>;
  ] || [
    respond >> <{ error: "invalid", issues: checked.error.issues }, 400>;
  ]
];
```

The schema is an executable contract. Reuse it in other Kuza modules with
`use "./schema.kuza"` or map to a client-side type manually. Zod 4.x is verified
(see [zod.md](zod.md)); async refinements/transforms are not supported inside
Kuza expressions.

## Option 2: Manual TypeScript type on the client

```ts
// src/types/item.ts
export interface Item {
  title: string;
  price: number;
}
```

Keep it next to the API client. When the Zod schema changes, update the type
manually - there is no automatic sync yet.

## Option 3: JSON Schema / OpenAPI manually

If other teams need a contract document, write `openapi.yaml` and keep it next
to `server.kuza`. Kuza does not generate a specification yet (this is a
`planned` direction). Do not present a hand-written schema as generated.

## Compatibility rules

- **Adding a field** is backward compatible if clients ignore unknown fields.
- **Removing or renaming a field** is breaking: introduce a new API version
  (`/api/v2/...`) or a parallel support period.
- **Types** - do not silently change `number` to `string`; that breaks clients.
- **Dates** - use ISO 8601 (`2024-01-15T09:30:00Z`) and `dayjs` for formatting
  on the client.
- **Errors** - keep one error shape: `{ error: string, issues?: unknown[] }`.

## Example: one error shape

```kuza
func notFound<> >> [
  respond >> <{ error: "not found" }, 404>;
];
```

Client:

```js
const res = await fetch(url);
if (!res.ok) {
  const problem = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  throw new Error(problem.error);
}
```

## Limitations

- No automatic type/OpenAPI generation from Kuza.
- Zod validates at runtime but does not emit client types.
- Async Zod refinements/transforms are not supported in Kuza expressions.
- API versioning is a project convention, not a built-in Kuza feature.

## Checklist

- [ ] The data shape is described in one place.
- [ ] The server validates input (Zod or manual checks).
- [ ] Client and server use identical field names and types.
- [ ] Errors share one format.
- [ ] Breaking changes go through a new API version.
- [ ] Dates use ISO 8601.

## Related

- [Zod + Kuza](zod.md)
- [Day.js + Kuza](dayjs.md)
- [Kuza frontend + Express backend](kuza-frontend-express-backend.md)
- [Integration catalog](README.md)

## Runnable example

The shared contract `packages/contracts/src/pricing.kuza` is used by the API,
React, Vue and the mobile client in `examples/monorepo-shared-contract`; the
test `packages/cli/tests/ecosystem.test.ts` verifies that all produce the same
result.
