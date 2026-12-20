# JSON5 + Kuza

**Статус:** `verified` · **Пакет:** `json5` · **Проверено с:** `2.2.3`

## Что это

JSON5.parse/stringify: комментарии, одинарные кавычки, trailing commas.

## Зачем

Парсинг JS-совместимых литералов.

## Установка

```bash
kuza integrate json5
npm install
```

Команда создаёт `kuza/integrations/json5/json5.kuza` и добавляет
`json5` в `package.json`.

Вручную:

```bash
npm install json5
```

## Использование

Пример (файл `kuza/integrations/json5/json5.kuza`):

```kuza
use "json5";
:data = json5.parse<"{ a: 1, b: [2, 3] }">;
log >> "a: " + data.a;
log >> "b: " + data.b.length;
```

Запуск:

```bash
npx kuza run kuza/integrations/json5/json5.kuza
```

Ожидаемый вывод:

```text
a: 1
b: 2
```

## Ограничения

- Проверена версия 2.2.3; reviver и cycle-detection не проверялись.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| json5 | 2.2.3 |
| Node.js | >= 20 |

## Проверка

- сгенерированный json5.kuza запускается через CLI с реальным json5 2.2.3
- parse разбирает JSON5 с одинарными ключами и возвращает объект

## Диагностика

**Cannot find package 'json5'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
