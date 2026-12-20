# Интеграции Kuza

Kuza — небольшой язык, который компилируется в обычный JavaScript. Он не
переписывает сторонние библиотеки и не подменяет их API: интеграция — это
проверенный способ вызвать пакет из кода Kuza (или вызвать Kuza из чужого
приложения) с честно описанными ограничениями.

Этот каталог отвечает на три вопроса:

1. **Что уже работает.** Только то, что покрыто тестом с настоящим пакетом.
2. **Как это установить.** Безопасно, без перезаписи существующих файлов.
3. **Что ещё не готово.** Приоритизированный список направлений, у которых
   совместимость ещё не подтверждена.

## Статусы (честно)

| Статус | Значение | Можно установить `kuza integrate`? |
| --- | --- | --- |
| `verified` | Реализовано, есть пример и тест с реальной версией пакета. | Да |
| `candidate` | Технический подход понятен, но адаптер/тест ещё не написаны. | Нет |
| `planned` | Направление в роадмапе. Совместимость не обещается. | Нет |

`kuza integrate <id>` отказывается ставить `candidate`/`planned`: иначе вы бы
получили файлы и зависимость без проверки. Статус меняется только вместе с
реальным тестом.

Чтобы не путать статусы каталога и статусы адаптеров, лексика
совместимости в SDK (`kuza-core` → `COMPATIBILITY_LEVELS`):

| Каталог / адаптер | Уровень | Значение |
| --- | --- | --- |
| `verified` | `verified` | Проверена тестом с реальной версией пакета |
| `candidate` | `experimental` | Подход оценен, адаптер/тест ещё не написаны |
| `planned` | `planned` | Направление в роадмапе, ничего не проверено |

Полный гид по адаптерам (обнаружение, валидация, применение): [../adapters.md](../adapters.md).

## Поиск, диагностика и адаптеры

```bash
kuza integrations --search zod            # поиск по id/имени/категория/статусу
kuza integrations --status verified --category data --json
kuza inspect zod                          # версия пакета, диапазон, рекомендации
kuza inspect                             # диагностика всех интеграций проекта
kuza integrate zod --check               # предflight без записи файлов
kuza adapters                             # обнаружение адаптеров (Adapter SDK)
kuza types main.kuza --out dist/types     # генерация .d.ts для .kuza-файла
kuza types --package zod                 # анализ .d.ts установленного пакета
```

Диагностика читает `package.json` проекта и установленные версии из
`node_modules`; `integrate --check` ничего не записывает.

Бенчмарки (компиляция, разрешение импортов пакетов, асинхронное выполнение,
загрузка ESM, память, стартап `kuza-core`): `node scripts/benchmarks.mjs`.

Проверить список из терминала:

```bash
kuza integrations          # verified + каталог
kuza integrations --json   # та же информация для инструментов
```

## Проверенные интеграции

| id | Пакет | Версия проверки | Категория | Что даёт |
| --- | --- | --- | --- | --- |
| `zod` | `zod` | `4.6.7` | validation | runtime-валидация данных и форм |
| `dayjs` | `dayjs` | `1.11.23` | dates | лёгкие иммутабельные даты |
| `react` | `react` | `19.3.1` | frontend | функции Kuza внутри React-компонентов |
| `express` | `express` | `5.3.0` | backend | Kuza-функции в Express и раздача сборки |
| `lodash` | `lodash` | `4.18.1` | utility | проверенные утилиты массивов, объектов и строк |
| `semver` | `semver` | `7.8.6` | utility | разбор и сравнение semver-версий |
| `marked` | `marked` | `18.4.2` | docs | Markdown в HTML |
| `ms` | `ms` | `2.1.3` | utility | разбор и форматирование длительностей |
| `pluralize` | `pluralize` | `8.0.0` | utility | английские множественные формы |
| `qs` | `qs` | `6.17.2` | data | разбор и сборка query-строк |
| `dotenv` | `dotenv` | `18.0.10` | config | чтение `.env` и переменных окружения |
| `yaml` | `yaml` | `2.9.1` | parsing | разбор и сериализация YAML |
| `uuid` | `uuid` | `14.0.3` | utility | генерация и проверка UUID v4 |
| `nanoid` | `nanoid` | `6.0.2` | utility | короткие уникальные идентификаторы |
| `cookie` | `cookie` | `2.0.2` | data | разбор и сериализация HTTP cookie |
| `jsonwebtoken` | `jsonwebtoken` | `9.0.3` | auth | подпись и проверка JWT |
| `minimatch` | `minimatch` | `11.0.19` | utility | сопоставление путей с glob-шаблонами |
| `picocolors` | `picocolors` | `1.1.1` | utility | раскраска терминального вывода |
| `validator` | `validator` | `13.15.35` | validation | строковые валидаторы email/URL и других форматов |
| `slugify` | `slugify` | `1.6.9` | utility | URL-безопасные slug-строки |
| `ajv` | `ajv` | `8.20.0` | validation | JSON-схемы валидации |
| `chalk` | `chalk` | `6.0.1` | utility | цветная выводка терминала |
| `moment` | `moment` | `2.31.0` | dates | даты и форматы |
| `cors` | `cors` | `2.8.6` | backend | CORS-middleware для Express |
| `helmet` | `helmet` | `9.0.0` | security | security-заголовки |
| `pino` | `pino` | `10.4.0` | logging | структурированные JSON-логи |
| `supertest` | `supertest` | `7.3.2` | testing | HTTP-утверждения |
| `undici` | `undici` | `8.14.1` | data-fetching | fetch/Request/Response |
| `better-sqlite3` | `better-sqlite3` | `13.2.0` | database | локальная SQLite |
| `zustand` | `zustand` | `5.1.0` | state | хранилище для client-состояния |
| `ws` | `ws` | `8.23.4` | realtime | WebSocket-соединения |
| `glob` | `glob` | `15.0.9` | utility | glob-поиск файлов |
| `vue` | `vue` | `3.5.48` | frontend | Vue 3 реактивность и SSR API |
| `json5` | `json5` | `2.2.3` | parsing | JS-совместимый JSON-парсинг |
| `axios` | `axios` | `1.22.0` | data-fetching | HTTP-клиент и конфигурация запросов |
| `date-fns` | `date-fns` | `4.4.0` | dates | функциональные даты |
| `rxjs` | `rxjs` | `7.8.2` | data | реактивные потоки Observable |
| `ramda` | `ramda` | `0.32.0` | utility | функциональные утилиты без мутаций |
| `koa` | `koa` | `3.3.1` | backend | минималистичный HTTP-фреймворк |
| `hono` | `hono` | `5.0.3` | backend | лёгкий web-standard фреймворк |
| `fastify` | `fastify` | `5.12.10` | backend | быстрый HTTP-фреймворк с inject |
| `cheerio` | `cheerio` | `1.2.0` | parsing | jQuery-подобный разбор HTML |
| `js-yaml` | `js-yaml` | `5.6.1` | parsing | YAML load/dump |
| `debug` | `debug` | `4.4.3` | logging | namespace-логирование через DEBUG |
| `lru-cache` | `lru-cache` | `11.6.3` | utility | LRU-кэш в памяти |

Документация по каждой: [`zod.md`](zod.md), [`dayjs.md`](dayjs.md),
[`react.md`](react.md), [`express.md`](express.md), [`lodash.md`](lodash.md),
[`semver.md`](semver.md), [`marked.md`](marked.md), [`ms.md`](ms.md),
[`pluralize.md`](pluralize.md), [`qs.md`](qs.md), [`dotenv.md`](dotenv.md),
[`yaml.md`](yaml.md), [`uuid.md`](uuid.md), [`nanoid.md`](nanoid.md),
[`cookie.md`](cookie.md), [`jsonwebtoken.md`](jsonwebtoken.md),
[`minimatch.md`](minimatch.md), [`picocolors.md`](picocolors.md),
[`validator.md`](validator.md), [`slugify.md`](slugify.md),
[`ajv.md`](ajv.md), [`chalk.md`](chalk.md), [`moment.md`](moment.md),
[`cors.md`](cors.md), [`helmet.md`](helmet.md), [`pino.md`](pino.md),
[`supertest.md`](supertest.md), [`undici.md`](undici.md),
[`better-sqlite3.md`](better-sqlite3.md), [`zustand.md`](zustand.md),
[`ws.md`](ws.md), [`glob.md`](glob.md), [`vue.md`](vue.md),
[`json5.md`](json5.md),
[`axios.md`](axios.md),
[`date-fns.md`](date-fns.md),
[`rxjs.md`](rxjs.md),
[`ramda.md`](ramda.md),
[`koa.md`](koa.md),
[`hono.md`](hono.md),
[`fastify.md`](fastify.md),
[`cheerio.md`](cheerio.md),
[`js-yaml.md`](js-yaml.md),
[`debug.md`](debug.md),
[`lru-cache.md`](lru-cache.md).

## Режимы установки

`kuza new`, `kuza init`, `kuza create` и postinstall используют один движок
установки. Он сначала **определяет проект**, а потом решает, что создавать.

| Режим | Пустой каталог | Существующий проект | Существующий Kuza-проект |
| --- | --- | --- | --- |
| `standard` (по умолчанию) | полный стартовый сайт | только зависимость `kuza-lang`, без landing/docs | ничего не меняет |
| `minimal` | `package.json` + зависимость | `package.json` + зависимость | зависимость не дублируется |
| `full` | полный стартовый сайт | досоздаёт недостающие файлы | досоздаёт недостающие файлы, существующие не трогает |
| `integration` | файлы одной интеграции | файлы интеграции + зависимость | файлы интеграции + зависимость |
| `custom` | только `--with <модули>` | только `--with <модули>` | только `--with <модули>` |
| `script` | консольный `main.kuza` | консольный `main.kuza` | консольный `main.kuza` |

Флаги:

```bash
kuza new my-site --mode standard
kuza new . --mode minimal                 # добавить Kuza в текущий проект
kuza new app --integration zod            # создать проект с проверенной интеграцией
kuza new . --mode custom --with page,docs # выбрать модули вручную
kuza new . --mode custom --with page --without env
kuza new . --dry-run                      # показать план, ничего не записывать
kuza new . --force                        # разрешить перезапись существующих файлов
kuza new . --allow-root                   # явно разрешить установку в корень monorepo
kuza new app --script                     # обратная совместимость: режим script
```

Модули для `custom`/`--with`/`--without`: `page`, `script`, `docs`, `agent`,
`env`, `readme`, `gitignore`, `integration`.

### Что считается «существующим проектом»

Определение смотрит на реальные признаки, а не на наличие `.git`:

- `package.json` с зависимостями, скриптами, `main`/`exports`/`bin` или
  workspace-конфигурацией;
- `tsconfig.json`, `vite.config.*`, `next.config.*`, `angular.json`,
  `pyproject.toml`, `requirements.txt`, `*.csproj`, `Cargo.toml`, `go.mod`,
  `pubspec.yaml`, `android/`, `ios/` и другие маркеры;
- исходники (`*.py`, `*.cs`, `*.ts`, `*.js`, `*.vue`, `*.svelte`, …);
- workspace-файлы (`pnpm-workspace.yaml`, `lerna.json`, `rush.json`, `nx.json`).

`README`, `LICENSE`, `CHANGELOG`, `.git`, `.gitignore`, `.vscode` **не**
считаются проектом: каталог с одним README всё ещё получает стартовый Kuza.

### Monorepo

В корне workspace (`packages/*`, `apps/*`, `pnpm-workspace.yaml`, …)
автоматическая установка отказывается что-либо писать. Это защищает корневой
`package.json` и чужие пакеты. Варианты:

- запустить установку внутри конкретного пакета (`packages/web`);
- передать целевой каталог: `kuza new packages/web`;
- явно разрешить корень: `kuza new . --allow-root` (осознанное решение).

Postinstall ведёт себя так же: в корне monorepo он молчит.

### Безопасность и идемпотентность

- Существующие файлы не перезаписываются без `--force`.
- Существующий Kuza-проект в режиме `standard` не меняется вообще.
- Битый `package.json` не перезаписывается: установка предупреждает и
  сохраняет файл как есть.
- Повторный запуск не дублирует зависимости и скрипты.
- `kuza remove` убирает только `kuza-lang` из `package.json`; ваши файлы
  остаются.

Отчёт установки показывает `Detected`, `Mode`, `Created`, `Updated`,
`Overwritten`, `Skipped`, зависимости, скрипты, интеграции, предупреждения и
следующие шаги. `--json` печатает тот же отчёт машинно.

### Переменные окружения postinstall

| Переменная | Действие |
| --- | --- |
| `KUZA_NO_POSTINSTALL=1` | полностью отключить автоматическую установку |
| `KUZA_INSTALL_MODE=minimal\|standard\|full\|script` | выбрать режим |
| `KUZA_INTEGRATIONS=zod,dayjs` | добавить проверенные интеграции |
| `npm_config_global=true` | глобальная установка всегда пропускается |

## Как добавить интеграцию

```bash
kuza integrate zod           # в текущем проекте
kuza integrate zod my-app    # в указанном каталоге
kuza integrate zod --dry-run # показать план
kuza integrate zod --json    # машинный отчёт
```

Что происходит:

1. проверяется статус (`verified`) и версия пакета;
2. создаются только файлы интеграции, которых ещё нет;
3. в `package.json` добавляется зависимость и скрипт (если их нет);
4. существующие файлы и скрипты сохраняются;
5. печатаются следующие шаги.

## Кросс-технологические сценарии

- [React в существующем проекте](react-existing-project.md) — постепенный
  перенос логики в Kuza без переписывания компонентов.
- [Kuza-фронтенд + Express-бэкенд](kuza-frontend-express-backend.md) —
  проверенный сценарий: Kuza собирает страницу, Express отдаёт API.
- [Vue-фронтенд + Kuza-бэкенд](vue-frontend-kuza-backend.md) — HTTP-контракт;
  статус честно помечен как непроверенный.
- [Мобильное приложение + Kuza-бэкенд](mobile-app-kuza-backend.md) — HTTP/JSON
  без нативных биндингов.
- [Общие контракты данных](shared-data-contracts.md) — как не расходиться
  фронтенду, бэкенду и Kuza.


Исполняемые сцены: `examples/monorepo-shared-contract` (monorepo +
общий контракт + Kuza-бэкенд + React/Vue SSR + mobile-клиент) проверяется
`packages/cli/tests/ecosystem.test.ts`; Express-сценарий —
`packages/cli/tests/integrations.test.ts`.

## Каталог (не проверено)

Ниже — приоритетные направления. Это не обещание совместимости, а план.
Актуальный список с причинами: `kuza integrations`.

**Frontend / UI:** Vite, Tailwind CSS, Vue, Next.js, Svelte, Angular, Solid,
TypeScript (генерация `.d.ts`), React Hook Form, Motion, GSAP, Three.js,
Chart.js, Recharts.

**State / data:** TanStack Query, Zustand, Redux Toolkit, Jotai, Axios.

**Backend / DB / auth:** Fastify, NestJS, Hono, Socket.IO, Firebase, Supabase,
Prisma, Drizzle, Mongoose, TypeORM, Redis, BullMQ, Passport, Auth.js,
Better Auth, Stripe, Nodemailer, OpenAPI, Swagger UI.

**Testing:** Vitest (генератор тестов), Playwright.

**Mobile:** Expo, React Native, React Navigation, NativeWind, Reanimated,
AsyncStorage, MMKV, Expo Notifications, Flutter, Kotlin Multiplatform, Native
Android, Native iOS.

**Другие языки:** Python (FastAPI/Django), C#/.NET, Java/Spring, PHP/Laravel,
Rust/WASM, Go.

У каждой записи в `kuza integrations` есть поле `gap` — чего именно не хватает
до статуса `verified`.
