# Zod + Kuza

**Статус:** `verified` · **Пакет:** `zod` · **Проверено с:** `4.6.7`

## Что это

[Zod](https://zod.dev) — runtime-валидация данных через схемы. Kuza вызывает
Zod напрямую: `use "zod";` загружает пакет, а методы схем (`object`, `string`,
`number`, `safeParse`, …) вызываются обычным синтаксисом команд.

## Зачем

- Один источник правды для форм, API-запросов и конфигурации.
- Проверка данных во время выполнения, а не только в TypeScript-редакторе.
- `safeParse` возвращает `{ success, data }` или `{ success, error }` без
  исключений — удобно для UI и серверных ответов.

## Установка

```bash
kuza integrate zod
npm install
```

Команда создаёт `kuza/integrations/zod/schema.kuza` и добавляет `zod` в
`package.json`. Существующие файлы и скрипты не меняются.

Вручную:

```bash
npm install zod
```

## Настройка

Дополнительная конфигурация не нужна. Пакет работает в Node.js и в браузере
через сборку/ESM.

Требования:

- Node.js >= 20 (как у Kuza);
- Zod 4.x. Проверена версия `4.6.7`; Zod 3 не тестировался.

## Использование

```kuza
use "zod";

:schema = zod.object<{
  name: zod.string<>.min<2>,
  email: zod.string<>.email<>,
  age: zod.number<>.int<>.min<18>
}>;

:result = schema.safeParse<{ name: "Ava", email: "ava@example.com", age: 22 }>;

?result.success >> [
  log >> "ok: " + result.data.name;
] || [
  log >> jsonStringify >> result.error.issues;
]
```

Запуск:

```bash
npx kuza run kuza/integrations/zod/schema.kuza
```

Ожидаемый вывод:

```text
valid user: Ava <ava@example.com>
invalid accepted? false
```

## Примеры

### Проверка тела запроса (серверный сценарий)

Обработчики `kuza serve` должны быть синхронными (см. ограничения ниже), а
`safeParse` синхронный, поэтому схема подходит для проверки уже полученного
тела:

```kuza
use "zod";

:userSchema = zod.object<{
  name: zod.string<>.min<1>,
  age: zod.number<>.int<>.min<0>
}>;

func save<> >> [
  :payload = requestBody;
  :checked = userSchema.safeParse<payload>;
  ?checked.success >> [
    respond >> <{ saved: true, user: checked.data }, 201>;
  ] || [
    respond >> <{ error: "invalid", issues: checked.error.issues }, 400>;
  ]
];
```

### Переиспользование схемы

Вынесите схему в отдельный `.kuza`-файл и подключайте локально:

```kuza
use "./schema.kuza";
```

## Ограничения

- Проверена только ветка Zod 4. API Zod 3 местами отличается.
- Асинхронные `refine`/`transform` возвращают `Promise`. В Kuza нет выражения
  `await` внутри выражений, поэтому асинхронную валидацию нужно оборачивать в
  JS-хост или `.then`-паттерн.
- Kuza не проверяет TypeScript-типы: вывод типов Zod полезен только в
  TypeScript-редакторе, а не в `.kuza`.
- Ошибки схемы — это данные (`result.error.issues`), а не диагностика Kuza.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| Zod | 4.6.7 |
| Node.js | >= 20 |

`kuza integrate zod` ставит диапазон `^4.0.0`. Если в проекте уже объявлена
другая мажорная версия, установка предупредит и не будет молча менять
`package.json`.

## Диагностика

**`Cannot find package 'zod'`** — пакет не установлен. Выполните `npm install`.

**`zod.object is not a function`** — загружен не тот экспорт или старая версия.
Проверьте `npm ls zod`; интеграция проверена на 4.x.

**`result.error` равен `undefined`** — используйте `safeParse` (а не `parse`) и
проверяйте `result.success` перед доступом к `data`/`error`.

**Асинхронная схема «зависает»** — `refine`/`transform` вернули `Promise`.
Перенесите такую проверку в JS-хост; синхронные схемы работают напрямую.

## Связанное

- [Каталог интеграций](README.md)
- [Общие контракты данных](shared-data-contracts.md)
