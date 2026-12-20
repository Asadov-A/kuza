# AJV + Kuza

**Статус:** `verified` · **Пакет:** `ajv` · **Проверено с:** `8.20.0`

## Что это

Схемы валидации JSON: Ajv.compile, addSchema, ошибки валидации.

## Зачем

Стандартная валидация JSON-схем без написания собственных проверок.

## Установка

```bash
kuza integrate ajv
npm install
```

Команда создаёт `kuza/integrations/ajv/ajv.kuza` и добавляет
`ajv` в `package.json`.

Вручную:

```bash
npm install ajv
```

## Использование

Пример (файл `kuza/integrations/ajv/ajv.kuza`):

```kuza
use "ajv";
:checker = new >> ajv.Ajv<>;
:validate = checker.compile<{ type: "object", properties: { name: { type: "string" } }, required: ["name"] }>;
log >> "valid: " + validate<{ name: "Kuza" }>;
log >> "invalid: " + validate<{ age: 1 }>;
```

Запуск:

```bash
npx kuza run kuza/integrations/ajv/ajv.kuza
```

Ожидаемый вывод:

```text
valid: true
invalid: false
```

## Ограничения

- Проверена версия 8.20.0; API старых 6.x отличается.
- Schema валидация проверена на простых схемах; сложные JSON Schema (unevaluatedProperties и т.п.) не тестировались.
- Переменная экземпляра не должна называться как модуль (`ajv`), иначе она перекрывает импорт — в примере `checker`.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| ajv | 8.20.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный ajv.kuza запускается через CLI с реальным ajv 8.20.0
- Ajv.compile валидирует объект и возвращает true/false для корректных и некорректных данных

## Диагностика

**Cannot find package 'ajv'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
