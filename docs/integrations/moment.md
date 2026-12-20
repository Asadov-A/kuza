# Moment.js + Kuza

**Статус:** `verified` · **Пакет:** `moment` · **Проверено с:** `2.31.0`

## Что это

Дата-обёртки: moment(), format(), diff(), isBefore/isAfter.

## Зачем

Лёгкая альтернатива dayjs для простых операций с датами.

## Установка

```bash
kuza integrate moment
npm install
```

Команда создаёт `kuza/integrations/moment/moment.kuza` и добавляет
`moment` в `package.json`.

Вручную:

```bash
npm install moment
```

## Использование

Пример (файл `kuza/integrations/moment/moment.kuza`):

```kuza
use "moment";
:m = moment<"2024-02-14">;
log >> "date: " + m.format<"YYYY-MM-DD">;
log >> "days: " + moment<"2024-02-16">.diff<m, "days">;
```

Запуск:

```bash
npx kuza run kuza/integrations/moment/moment.kuza
```

Ожидаемый вывод:

```text
date: 2024-02-14
days: 2
```

## Ограничения

- Проверена версия 2.31.0; moment в maintenance-режиме.
- Locale-опции и плагины moment не проверялись.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| moment | 2.31.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный moment.kuza запускается через CLI с реальным moment 2.31.0
- format и diff возвращают ожидаемые дату и разницу дней

## Диагностика

**Cannot find package 'moment'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
