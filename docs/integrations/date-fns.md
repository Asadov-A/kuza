# date-fns + Kuza

**Статус:** `verified` · **Пакет:** `date-fns` · **Проверено с:** `4.4.0`

## Что это

Функциональные даты: parseISO, format, addDays и др.

## Зачем

Популярная альтернатива dayjs/moment с tree-shakeable функциями.

## Установка

```bash
kuza integrate date-fns
npm install
```

Команда создаёт `kuza/integrations/date-fns/date-fns.kuza` и добавляет
`date-fns` в `package.json`.

Вручную:

```bash
npm install date-fns
```

## Использование

Пример (файл `kuza/integrations/date-fns/date-fns.kuza`):

```kuza
use "date-fns";
:d = date_fns.parseISO<"2024-02-14">;
log >> "date: " + date_fns.format<d, "yyyy-MM-dd">;
```

Запуск:

```bash
npx kuza run kuza/integrations/date-fns/date-fns.kuza
```

Ожидаемый вывод:

```text
date: 2024-02-14
```

## Ограничения

- Проверена версия 4.4.0; API v2/v3 отличается.
- Часовые пояса и locale-опции не тестировались.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| date-fns | 4.4.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный date-fns.kuza запускается через CLI с реальным date-fns 4.4.0
- parseISO + format возвращают исходную дату

## Диагностика

**Cannot find package 'date-fns'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
