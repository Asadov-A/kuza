# Адаптеры Kuza (Adapter SDK)

**Статус:** официальный механизм для сторонних интеграций, описанный в коде
(`packages/core/src/adapter.ts`, `packages/cli/src/adapters.ts`).
Не является интеграцией из каталога: адаптер объявляется явно.

## Зачем

`kuza integrate` устанавливает только проверенные интеграции (реальные тесты
с настоящим пакетом). Если сторонний проект хочет подключить своё решение,
он может:

- объявить адаптер как обычный JSON/ESM-модуль;
- описать метаданные: версию пакета, диапазон Kuza, уровень совместимости,
  файлы, хуки `setup`;
- применить адаптер командой `kuza adapters --apply <id>` (без перезаписи
  существующих файлов без `--force`);
- проверить совместимость через `checkAdapterCompatibility` / CLI.

Ядро Kuza не изменяется: адаптер — это отдельный модуль с собственной
валидацией.

## Статусы совместимости (честная лексика)

`kuza-core` экспортирует `COMPATIBILITY_LEVELS`:

- `native` — интеграция встроена в Kuza (языковые возможности ядра).
- `verified` — проверена тестом с реальной версией пакета (как в каталоге
  интеграций: `verified`).
- `official-adapter` — сторонний адаптер, проверенный через SDK, но не
  интеграция каталога.
- `partial` — совместима частично; не гарантируется полная функциональность.
- `experimental` — экспериментальная; может меняться без предупреждения.
- `planned` — цель в roadmap; ничего не проверено.

Со старыми статусами каталога (`verified` / `candidate` / `planned`) они
мапятся: `verified` → `verified`, `candidate` → `experimental`,
`planned` → `planned`. `kuza integrate` по-прежнему принимает только
`verified`.

## Объект адаптера

```ts
import { defineAdapter, validateAdapter, checkAdapterCompatibility } from "kuza-core";

const adapter = defineAdapter({
  apiVersion: 1,
  id: "acme-forms",
  name: "Acme Forms",
  version: "1.2.3",
  package: { name: "acme-forms", range: "^2.0.0", testedWith: "2.4.0" },
  compatibility: { level: "official-adapter", kuza: "^0.5.0" },
  files: [{ path: "kuza/integrations/acme-forms/demo.kuza", content: "use \"acme-forms\";\n" }],
  docs: "docs/integrations/acme-forms.md",
});

validateAdapter(adapter); // { valid: true, errors: [], warnings: [], adapter }
checkAdapterCompatibility(adapter, { kuzaVersion: "0.5.8", nodeVersion: "22.1.0" });
```

Правила валидации (`validateAdapter`):

- `apiVersion` должен быть `1`; `id` — `[a-z0-9][a-z0-9-]*`;
  `version` — semver; `compatibility.level` — один из `COMPATIBILITY_LEVELS`;
- `compatibility.kuza` — корректный semver range;
- пути файлов не должны быть абсолютными, содержать `..` или идти вне проекта;
- `files` — массив `{ path, content }` или функция от `AdapterContext`;
- хуки: только `hooks.setup`.

## Обнаружение

Адаптеры ищутся явно (Kuza не сканирует произвольные каталоги `node_modules`):

1. `package.json` → `"kuza": { "adapters": ["path-or-dir"] }`;
2. файлы `kuza.adapters.json`, `kuza.adapters.mjs`, `kuza.adapters.js`;
3. каталоги `adapters/` и `kuza/adapters/` (файлы `*.adapter.json`,
   `*.adapter.mjs`, `*.adapter.js`);
4. переменная окружения `KUZA_ADAPTERS` (пути через `;`/`:` на Windows или `,`).

Дополнительно, детерминированно и без сканирования всего `node_modules`:

- простые glob-шаблоны в объявленных путях (`adapters/*.adapter.json`);
- явно названный npm-пакет (`"adapters": ["my-adapter-pkg"]`): читается только
  его `package.json` → `kuza.adapters`/`kuza.adapter`, затем указанные файлы.

JSON-адаптер — объект. ESM-адаптер — `export default {...}` или
`export const adapters = [...]` / `export const adapter = {...}`.

## Жизненный цикл

Порядок фиксирован (`ADAPTER_LIFECYCLE` в `packages/cli/src/adapters.ts` и в
`kuza adapters --json`):

1. **discover** — явные источники из конфигурации/окружения;
2. **validate** — контракт Adapter SDK (`validateAdapter`);
3. **compatibility** — версия Kuza, Node, рантайм-возможности;
4. **dependencies** — пакет адаптера объявлен/установлен, версия в диапазоне;
5. **conflicts** — дубликаты `id` и одинаковые файлы с разным содержимым;
6. **apply-files** — запись файлов (без перезаписи без `--force`);
7. **setup-hook** — `hooks.setup` только после успешной записи.

Диагностика (`kuza adapters`) показывает все шаги сразу; `--apply` отказывается
работать при конфликтах, а проблемы зависимостей печатает как предупреждения
(файлы адаптера могут быть самодостаточными).

## CLI

```bash
kuza adapters                 # список найденных адаптеров
kuza adapters --json          # то же для инструментов
kuza adapters --apply acme-forms [--dry-run] [--force]
kuza adapters --dir <папка>
```

- `--apply <id>` применяет адаптер: пишет `files` (без перезаписи без
  `--force`) и вызывает `hooks.setup`.
- `--dry-run` показывает план без записи файлов.
- Несовместимый адаптер при `--apply` даёт exit code 1; `kuza adapters
  --json` при этом завершается с кодом 0, потому что это диагностика.

## API (TypeScript)

Из `kuza-core`:

- `defineAdapter`, `validateAdapter`, `checkAdapterCompatibility`,
  `createAdapterContext`;
- типы `KuzaAdapter`, `AdapterContext`, `AdapterCompatibilityReport`,
  `AdapterIssue`, `AdapterValidationResult`.

`checkAdapterCompatibility(adapter, { kuzaVersion, nodeVersion, runtime })`
проверяет диапазон Kuza, версию Node и перечисленные runtime-фичи. Браузерные
адаптеры получают предупреждение (`compatibility.browser`), а не ошибку.

## Что не делает Kuza

- Не сканирует `node_modules` на наличие адаптеров.
- Не публикует адаптеры и не устанавливает сторонние пакеты как интеграции
  каталога.
- Не изменяет файлы адаптера без явного `--apply`/`--force`.

## Связанное

- Каталог интеграций: [docs/integrations/README.md](integrations/README.md)
- Язык и рантайм: `kuza-core` API `use`, `mapAsync`, `forEachAsync` и т.д.
