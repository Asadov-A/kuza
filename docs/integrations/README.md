# Kuza integrations

Kuza is a small language that compiles to JavaScript. Integrations are verified adapters with real package tests and documented limits. This catalogue is generated from the compiled integration definitions and the English metadata overlay.

- Verified and installable: **47**
- Candidate (not installable): **68**
- Planned (not installable): **72**
- Total tracked entries: **187**

## Status rules

| Status | Meaning | Installable with `kuza integrate`? |
| --- | --- | --- |
| `verified` | Implemented adapter with real package tests, verified version and documented limits. | Yes |
| `candidate` | Researched candidate; adapter and/or end-to-end tests are not complete. | No |
| `planned` | On the roadmap only. | No |

`kuza integrate <id>` refuses `candidate` and `planned` entries: it never writes a stub or claims verification without a real test. Attempting to install one exits with an error and a gap description.

## Commands

```bash
npx kuza integrations                         # verified entries and roadmap counts
npx kuza integrations --status verified       # filter by status
npx kuza integrations --category data         # filter by category
npx kuza integrations --search zod            # search id, name, category and summary
npx kuza integrations --json                  # machine-readable catalogue
npx kuza inspect zod                          # installed version and diagnostics
npx kuza integrate zod                        # safely add a verified integration
npx kuza integrate zod --check                # dry-run preflight
npx kuza adapters                             # third-party Adapter SDK discovery
```

## Verified integrations

| id | Package | Tested with | Category | Summary | Guide |
| --- | --- | --- | --- | --- | --- |
| `zod` | `zod` | `4.6.7` | validation | Runtime data validation with schemas: parse or safeParse data and get typed error issues instead of exceptions. | [docs](zod.md) |
| `react` | `react` | `19.3.1` | frontend | Use Kuza logic in React components: export Kuza functions as an ES module with `kuza build --lib` and import them from JSX. | [docs](react.md) |
| `express` | `express` | `5.3.0` | backend | Build Express 5 servers and call Kuza-compiled logic from route handlers via a standard ES module boundary. | [docs](express.md) |
| `dayjs` | `dayjs` | `1.11.23` | dates | Parse, format, add and subtract dates with the small Day.js library through the default-import interop. | [docs](dayjs.md) |
| `lodash` | `lodash` | `4.18.1` | utility | Call Lodash utilities (chunk, uniq, merge, camelCase and more) on Kuza values through a plain namespace object. | [docs](lodash.md) |
| `nextjs` | `next` | `16.5.3` | frontend | Import compiled Kuza functions into Next.js server components. | [docs](nextjs.md) |
| `semver` | `semver` | `7.8.6` | utility | Evaluate semantic version ranges and bump versions with the standard semver package. | [docs](semver.md) |
| `marked` | `marked` | `18.4.2` | docs | Convert Markdown to HTML with the Marked parser. | [docs](marked.md) |
| `nestjs` | `@nestjs/core` | `12.7.4` | backend | Call compiled Kuza functions from NestJS controllers and providers. | [docs](nestjs.md) |
| `ms` | `ms` | `2.1.3` | utility | Convert human-readable time spans such as "2 days" or "2m" to milliseconds and back. | [docs](ms.md) |
| `pluralize` | `pluralize` | `8.0.0` | utility | Pluralize and singularize English words with the pluralize package. | [docs](pluralize.md) |
| `qs` | `qs` | `6.17.2` | data | Parse and stringify URL query strings, including nested keys and repeated values. | [docs](qs.md) |
| `dotenv` | `dotenv` | `18.0.10` | config | Parse .env files and configuration strings into plain objects. | [docs](dotenv.md) |
| `yaml` | `yaml` | `2.9.1` | parsing | Parse and stringify YAML documents with the yaml package. | [docs](yaml.md) |
| `uuid` | `uuid` | `14.0.3` | utility | Generate RFC 4122 UUIDs and validate UUID strings. | [docs](uuid.md) |
| `nanoid` | `nanoid` | `6.0.2` | utility | Generate compact URL-safe unique IDs with configurable length. | [docs](nanoid.md) |
| `cookie` | `cookie` | `2.0.2` | data | Parse Cookie request headers and serialize Set-Cookie values. | [docs](cookie.md) |
| `jsonwebtoken` | `jsonwebtoken` | `9.0.3` | auth | Sign and verify JSON Web Tokens for authentication flows. | [docs](jsonwebtoken.md) |
| `minimatch` | `minimatch` | `11.0.19` | utility | Match file paths against glob patterns using minimatch. | [docs](minimatch.md) |
| `picocolors` | `picocolors` | `1.1.1` | utility | Add ANSI colors to terminal output with the tiny picocolors library. | [docs](picocolors.md) |
| `validator` | `validator` | `13.15.35` | validation | Validate and sanitize strings: emails, URLs, numbers and more with the validator package. | [docs](validator.md) |
| `slugify` | `slugify` | `1.6.9` | utility | Turn titles and arbitrary strings into URL-safe slugs. | [docs](slugify.md) |
| `ajv` | `ajv` | `8.20.0` | validation | Validate JSON data against JSON Schema with AJV. | [docs](ajv.md) |
| `chalk` | `chalk` | `6.0.1` | utility | Style terminal strings with Chalk (colors, bold, underline). | [docs](chalk.md) |
| `moment` | `moment` | `2.31.0` | dates | Legacy date-time library for parsing, formatting and date arithmetic. | [docs](moment.md) |
| `cors` | `cors` | `2.8.6` | backend | Create a CORS middleware function from the cors package for an Express-style server. | [docs](cors.md) |
| `helmet` | `helmet` | `9.0.0` | security | Apply security-related HTTP headers using Helmet middleware. | [docs](helmet.md) |
| `pino` | `pino` | `10.4.0` | logging | Structured JSON logging with Pino. | [docs](pino.md) |
| `supertest` | `supertest` | `7.3.2` | testing | Test HTTP handlers by sending requests to an Express-style app in-process. | [docs](supertest.md) |
| `undici` | `undici` | `8.14.1` | data-fetching | Use Node.js's HTTP client primitives (Response, fetch, MIME parsing) from Undici. | [docs](undici.md) |
| `better-sqlite3` | `better-sqlite3` | `13.2.0` | database | Synchronous SQLite access: open a database, run SQL and read rows with better-sqlite3. | [docs](better-sqlite3.md) |
| `zustand` | `zustand` | `5.1.0` | state | Create a small global state store with Zustand's vanilla API and read or update it from Kuza. | [docs](zustand.md) |
| `ws` | `ws` | `8.23.4` | realtime | Create WebSocket servers and clients with the ws library. | [docs](ws.md) |
| `glob` | `glob` | `15.0.9` | utility | Find files by glob pattern with the glob package. | [docs](glob.md) |
| `vue` | `vue` | `3.5.48` | frontend | Use Kuza logic inside Vue apps through a compiled ES module and Vue's reactivity API. | [docs](vue.md) |
| `json5` | `json5` | `2.2.3` | parsing | Parse JSON5 (comments, trailing commas, unquoted keys) into plain JavaScript objects. | [docs](json5.md) |
| `axios` | `axios` | `1.22.0` | data-fetching | Use Axios for HTTP requests and URL building with interceptors and instance configuration. | [docs](axios.md) |
| `date-fns` | `date-fns` | `4.4.0` | dates | Immutable date utility functions: parse ISO dates, format, add and compare. | [docs](date-fns.md) |
| `rxjs` | `rxjs` | `7.8.2` | data | Compose asynchronous streams with Observables and operators from RxJS. | [docs](rxjs.md) |
| `ramda` | `ramda` | `0.32.0` | utility | Use Ramda's curried, data-first utilities for functional data transformations. | [docs](ramda.md) |
| `koa` | `koa` | `3.3.1` | backend | Create Koa servers and middleware chains with Koa's context and response API. | [docs](koa.md) |
| `hono` | `hono` | `5.0.3` | backend | Build web-standard HTTP handlers and apps with Hono's routing and request helpers. | [docs](hono.md) |
| `fastify` | `fastify` | `5.12.10` | backend | Create Fastify servers, register routes and test them with the built-in inject API. | [docs](fastify.md) |
| `cheerio` | `cheerio` | `1.2.0` | parsing | Parse HTML and query it with jQuery-like selectors using Cheerio. | [docs](cheerio.md) |
| `js-yaml` | `js-yaml` | `5.6.1` | parsing | Parse and dump YAML with js-yaml, including nested objects and lists. | [docs](js-yaml.md) |
| `debug` | `debug` | `4.4.3` | logging | Namespaced debug logging controlled by the DEBUG environment variable. | [docs](debug.md) |
| `lru-cache` | `lru-cache` | `11.6.3` | utility | In-memory least-recently-used cache with size limits and eviction. | [docs](lru-cache.md) |

## Guides

- [Using Kuza inside an existing React project](react-existing-project.md)
- [Vue frontend with a Kuza backend](vue-frontend-kuza-backend.md)
- [Kuza frontend with an Express backend](kuza-frontend-express-backend.md)
- [Shared data contracts across frontend, backend and tests](shared-data-contracts.md)
- [Mobile app with a Kuza backend](mobile-app-kuza-backend.md)

## Roadmap: candidate integrations

These entries are tracked but **not installable**. They require a verified adapter and end-to-end test first.

| id | Package | Category | Summary |
| --- | --- | --- | --- |
| `vite` | `vite` | build | Candidate integration: Vite (vite) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `tailwindcss` | `tailwindcss` | ui | Candidate integration: Tailwind CSS (tailwindcss) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `svelte` | `svelte` | frontend | Candidate integration: Svelte (svelte) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `typescript` | `typescript` | build | Candidate integration: TypeScript (typescript) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `three` | `three` | three-d | Candidate integration: Three.js (three) for three d. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `chartjs` | `chart.js` | charts | Candidate integration: Chart.js (chart.js) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `prisma` | `@prisma/client` | database | Candidate integration: Prisma (@prisma/client) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `drizzle` | `drizzle-orm` | database | Candidate integration: Drizzle ORM (drizzle-orm) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `nodemailer` | `nodemailer` | email | Candidate integration: Nodemailer (nodemailer) for email. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `vitest` | `vitest` | testing | Candidate integration: Vitest (vitest) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `esbuild` | `esbuild` | build | Candidate integration: esbuild (esbuild) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `tsup` | `tsup` | build | Candidate integration: tsup (tsup) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `turbo` | `turbo` | build | Candidate integration: Turborepo (turbo) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `pnpm` | `pnpm` | package-manager | Candidate integration: pnpm (pnpm) for package manager. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `swc` | `@swc/core` | build | Candidate integration: SWC (@swc/core) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `babel` | `babel` | build | Candidate integration: Babel (babel) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `postcss` | `postcss` | build | Candidate integration: PostCSS (postcss) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `sass` | `sass` | ui | Candidate integration: Sass (sass) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `biome` | `@biomejs/biome` | build | Candidate integration: Biome (@biomejs/biome) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `eslint` | `eslint` | build | Candidate integration: ESLint (eslint) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `prettier` | `prettier` | build | Candidate integration: Prettier (prettier) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `husky` | `husky` | build | Candidate integration: Husky (husky) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `lint-staged` | `lint-staged` | build | Candidate integration: lint-staged (lint-staged) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `jest` | `jest` | testing | Candidate integration: Jest (jest) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `mocha` | `mocha` | testing | Candidate integration: Mocha (mocha) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `cypress` | `cypress` | testing | Candidate integration: Cypress (cypress) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `testing-library` | `@testing-library/react` | testing | Candidate integration: Testing Library (@testing-library/react) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `storybook` | `storybook` | testing | Candidate integration: Storybook (storybook) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `msw` | `msw` | testing | Candidate integration: MSW (msw) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `faker` | `@faker-js/faker` | testing | Candidate integration: Faker (@faker-js/faker) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `tanstack-table` | `@tanstack/react-table` | ui | Candidate integration: TanStack Table (@tanstack/react-table) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `tanstack-router` | `@tanstack/react-router` | frontend | Candidate integration: TanStack Router (@tanstack/react-router) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `react-router` | `react-router` | frontend | Candidate integration: React Router (react-router) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `pinia` | `pinia` | state | Candidate integration: Pinia (pinia) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `mobx` | `mobx` | state | Candidate integration: MobX (mobx) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `swr` | `swr` | data-fetching | Candidate integration: SWR (swr) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `ky` | `ky` | data-fetching | Candidate integration: Ky (ky) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `ofetch` | `ofetch` | data-fetching | Candidate integration: ofetch (ofetch) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `got` | `got` | data-fetching | Candidate integration: Got (got) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `graphql` | `graphql` | data | Candidate integration: GraphQL (graphql) for data. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `apollo-client` | `@apollo/client` | data-fetching | Candidate integration: Apollo Client (@apollo/client) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `trpc` | `@trpc/server` | backend | Candidate integration: tRPC (@trpc/server) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `valibot` | `valibot` | validation | Candidate integration: Valibot (valibot) for validation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `yup` | `yup` | validation | Candidate integration: Yup (yup) for validation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `joi` | `joi` | validation | Candidate integration: Joi (joi) for validation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `luxon` | `luxon` | dates | Candidate integration: Luxon (luxon) for dates. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `graphql-yoga` | `graphql-yoga` | backend | Candidate integration: GraphQL Yoga (graphql-yoga) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `knex` | `knex` | database | Candidate integration: Knex (knex) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `sequelize` | `sequelize` | database | Candidate integration: Sequelize (sequelize) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `pg` | `pg` | database | Candidate integration: pg (pg) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `mysql2` | `mysql2` | database | Candidate integration: mysql2 (mysql2) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `mongodb` | `mongodb` | database | Candidate integration: MongoDB (mongodb) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `ioredis` | `ioredis` | database | Candidate integration: ioredis (ioredis) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `kafkajs` | `kafkajs` | queue | Candidate integration: KafkaJS (kafkajs) for queue. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `node-cron` | `node-cron` | backend | Candidate integration: node-cron (node-cron) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `winston` | `winston` | logging | Candidate integration: Winston (winston) for logging. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `rate-limiter-flexible` | `rate-limiter-flexible` | security | Candidate integration: rate-limiter-flexible (rate-limiter-flexible) for security. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `bcryptjs` | `bcryptjs` | security | Candidate integration: bcryptjs (bcryptjs) for security. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `jose` | `jose` | security | Candidate integration: jose (jose) for security. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `vue-router` | `vue-router` | frontend | Candidate integration: Vue Router (vue-router) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `nuxt` | `nuxt` | frontend | Candidate integration: Nuxt (nuxt) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `astro` | `astro` | frontend | Candidate integration: Astro (astro) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `lit` | `lit` | frontend | Candidate integration: Lit (lit) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `radix-ui` | `@radix-ui/react-dialog` | ui | Candidate integration: Radix UI (@radix-ui/react-dialog) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `headlessui` | `@headlessui/react` | ui | Candidate integration: Headless UI (@headlessui/react) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `d3` | `d3` | charts | Candidate integration: D3 (d3) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `echarts` | `echarts` | charts | Candidate integration: ECharts (echarts) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `capacitor` | `@capacitor/core` | mobile | Candidate integration: Capacitor (@capacitor/core) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |

## Roadmap: planned integrations

These entries are planned only and **not installable**.

| id | Package | Category | Summary |
| --- | --- | --- | --- |
| `angular` | `@angular/core` | frontend | Planned integration: Angular (@angular/core) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `solid` | `solid-js` | frontend | Planned integration: SolidJS (solid-js) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `tanstack-query` | `@tanstack/query-core` | data-fetching | Planned integration: TanStack Query (@tanstack/query-core) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `redux-toolkit` | `@reduxjs/toolkit` | state | Planned integration: Redux Toolkit (@reduxjs/toolkit) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `jotai` | `jotai` | state | Planned integration: Jotai (jotai) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `react-hook-form` | `react-hook-form` | ui | Planned integration: React Hook Form (react-hook-form) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `framer-motion` | `motion` | animation | Planned integration: Motion (Framer Motion) (motion) for animation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `gsap` | `gsap` | animation | Planned integration: GSAP (gsap) for animation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `recharts` | `recharts` | charts | Planned integration: Recharts (recharts) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `socketio` | `socket.io` | realtime | Planned integration: Socket.IO (socket.io) for realtime. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `firebase` | `firebase` | backend | Planned integration: Firebase (firebase) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `supabase` | `@supabase/supabase-js` | backend | Planned integration: Supabase (@supabase/supabase-js) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `mongoose` | `mongoose` | database | Planned integration: Mongoose (mongoose) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `typeorm` | `typeorm` | database | Planned integration: TypeORM (typeorm) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `redis` | `redis` | database | Planned integration: Redis (redis) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `bullmq` | `bullmq` | backend | Planned integration: BullMQ (bullmq) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `passport` | `passport` | auth | Planned integration: Passport (passport) for auth. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `authjs` | `next-auth` | auth | Planned integration: Auth.js (next-auth) for auth. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `better-auth` | `better-auth` | auth | Planned integration: Better Auth (better-auth) for auth. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `stripe` | `stripe` | payments | Planned integration: Stripe (stripe) for payments. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `openapi` | `openapi3-ts` | docs | Planned integration: OpenAPI (openapi3-ts) for docs. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `swagger` | `swagger-ui-express` | docs | Planned integration: Swagger UI (swagger-ui-express) for docs. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `playwright` | `@playwright/test` | testing | Planned integration: Playwright (@playwright/test) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `expo` | `expo` | mobile | Planned integration: Expo (expo) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `react-native` | `react-native` | mobile | Planned integration: React Native (react-native) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `react-navigation` | `@react-navigation/native` | mobile | Planned integration: React Navigation (@react-navigation/native) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `nativewind` | `nativewind` | mobile | Planned integration: NativeWind (nativewind) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `reanimated` | `react-native-reanimated` | mobile | Planned integration: React Native Reanimated (react-native-reanimated) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `async-storage` | `@react-native-async-storage/async-storage` | mobile | Planned integration: AsyncStorage (@react-native-async-storage/async-storage) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `mmkv` | `react-native-mmkv` | mobile | Planned integration: React Native MMKV (react-native-mmkv) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `expo-notifications` | `expo-notifications` | mobile | Planned integration: Expo Notifications (expo-notifications) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `flutter` | `flutter` | mobile | Planned integration: Flutter (flutter) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `kotlin-multiplatform` | `kotlin` | mobile | Planned integration: Kotlin Multiplatform (kotlin) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `native-android` | `android` | mobile | Planned integration: Native Android (android) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `native-ios` | `ios` | mobile | Planned integration: Native iOS (ios) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `python` | `python` | language | Planned integration: Python (FastAPI/Django) (python) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `dotnet` | `dotnet` | language | Planned integration: C# / .NET (ASP.NET) (dotnet) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `java-spring` | `spring-boot` | language | Planned integration: Java / Spring Boot (spring-boot) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `laravel` | `laravel` | language | Planned integration: PHP / Laravel (laravel) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `rust` | `wasm-bindgen` | language | Planned integration: Rust / WebAssembly (wasm-bindgen) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `go` | `go` | language | Planned integration: Go (go) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `rollup` | `rollup` | build | Planned integration: Rollup (rollup) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `webpack` | `webpack` | build | Planned integration: webpack (webpack) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `parcel` | `parcel` | build | Planned integration: Parcel (parcel) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `nx` | `nx` | build | Planned integration: Nx (nx) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `yarn` | `yarn` | package-manager | Planned integration: Yarn (yarn) for package manager. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `autoprefixer` | `autoprefixer` | ui | Planned integration: Autoprefixer (autoprefixer) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `stylelint` | `stylelint` | build | Planned integration: Stylelint (stylelint) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `changesets` | `@changesets/cli` | build | Planned integration: Changesets (@changesets/cli) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `ava` | `ava` | testing | Planned integration: AVA (ava) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `happy-dom` | `happy-dom` | testing | Planned integration: Happy DOM (happy-dom) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `sinon` | `sinon` | testing | Planned integration: Sinon (sinon) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `vuex` | `vuex` | state | Planned integration: Vuex (vuex) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `valtio` | `valtio` | state | Planned integration: Valtio (valtio) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `urql` | `urql` | data-fetching | Planned integration: urql (urql) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `hapi` | `@hapi/hapi` | backend | Planned integration: hapi (@hapi/hapi) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `apollo-server` | `@apollo/server` | backend | Planned integration: Apollo Server (@apollo/server) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `mikro-orm` | `@mikro-orm/core` | database | Planned integration: MikroORM (@mikro-orm/core) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `amqplib` | `amqplib` | queue | Planned integration: RabbitMQ (amqplib) (amqplib) for queue. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `agenda` | `agenda` | queue | Planned integration: Agenda (agenda) for queue. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `morgan` | `morgan` | logging | Planned integration: Morgan (morgan) for logging. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `argon2` | `argon2` | security | Planned integration: Argon2 (argon2) for security. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `oauth2-server` | `oauth2-server` | auth | Planned integration: OAuth2 Server (oauth2-server) for auth. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `preact` | `preact` | frontend | Planned integration: Preact (preact) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `alpinejs` | `alpinejs` | frontend | Planned integration: Alpine.js (alpinejs) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `sveltekit` | `@sveltejs/kit` | frontend | Planned integration: SvelteKit (@sveltejs/kit) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `daisyui` | `daisyui` | ui | Planned integration: daisyUI (daisyui) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `chakra-ui` | `@chakra-ui/react` | ui | Planned integration: Chakra UI (@chakra-ui/react) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `mantine` | `@mantine/core` | ui | Planned integration: Mantine (@mantine/core) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `apexcharts` | `apexcharts` | charts | Planned integration: ApexCharts (apexcharts) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `pixi` | `pixi.js` | three-d | Planned integration: PixiJS (pixi.js) for three d. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |
| `mapbox-gl` | `mapbox-gl` | ui | Planned integration: Mapbox GL (mapbox-gl) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet. |

## Categories

| Category | Entries |
| --- | --- |
| animation | 2 |
| auth | 5 |
| backend | 14 |
| build | 19 |
| charts | 5 |
| config | 1 |
| data | 4 |
| data-fetching | 9 |
| database | 13 |
| dates | 4 |
| docs | 3 |
| email | 1 |
| frontend | 15 |
| language | 6 |
| logging | 4 |
| mobile | 13 |
| package-manager | 2 |
| parsing | 4 |
| payments | 1 |
| queue | 3 |
| realtime | 2 |
| security | 5 |
| state | 7 |
| testing | 13 |
| three-d | 2 |
| ui | 11 |
| utility | 13 |
| validation | 6 |

## Adapter SDK

Adapter lifecycle, capability flags and validation rules are documented in [../adapters.md](../adapters.md). To add a verified integration, implement a real adapter with tests, update the catalogue, run `npm run build`, and regenerate docs with `npm run docs:integrations`.
