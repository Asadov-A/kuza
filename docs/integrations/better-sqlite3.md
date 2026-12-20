# better-sqlite3 + Kuza

**Статус:** `verified` · **Пакет:** `better-sqlite3` · **Проверено с:** `13.2.0`

## Что это

Синхронный SQLite: new Database, exec, prepare, run/get/all.

## Зачем

Локальная БД без внешнего сервера.

## Установка

```bash
kuza integrate better-sqlite3
npm install
```

Команда создаёт `kuza/integrations/better-sqlite3/better-sqlite3.kuza` и добавляет
`better-sqlite3` в `package.json`.

Вручную:

```bash
npm install better-sqlite3
```

## Использование

Пример (файл `kuza/integrations/better-sqlite3/better-sqlite3.kuza`):

```kuza
use "better-sqlite3";
:db = new >> better_sqlite3<":memory:">;
db.exec<"CREATE TABLE t (a INTEGER); INSERT INTO t VALUES (41), (1);">;
:row = db.prepare<"SELECT SUM(a) AS total FROM t">.get<>;
log >> "sqlite total: " + row.total;
```

Запуск:

```bash
npx kuza run kuza/integrations/better-sqlite3/better-sqlite3.kuza
```

Ожидаемый вывод:

```text
sqlite total: 42
```

## Ограничения

- Проверена версия 13.2.0; миграции и транзакции не тестировались.
- Реальные запросы проверялись только в памяти.
- Пакет содержит нативный модуль: он должен собраться для вашей платформы/Node.
- Имя пакета с дефисом становится переменной `better_sqlite3`.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| better-sqlite3 | 13.2.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный better-sqlite3.kuza запускается через CLI с реальным better-sqlite3 13.2.0
- SQLite в памяти выполняет CREATE/INSERT/SELECT и возвращает SUM = 42 через new-конструктор

## Диагностика

**Cannot find package 'better-sqlite3'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
