# Undici + Kuza

**Статус:** `verified` · **Пакет:** `undici` · **Проверено с:** `8.14.1`

## Что это

fetch/Request/Response: undici.fetch, Request, Response.

## Зачем

Низкоуровневый HTTP-клиент без глобального fetch.

## Установка

```bash
kuza integrate undici
npm install
```

Команда создаёт `kuza/integrations/undici/undici.kuza` и добавляет
`undici` в `package.json`.

Вручную:

```bash
npm install undici
```

## Использование

Пример (файл `kuza/integrations/undici/undici.kuza`):

```kuza
use "undici";
:response = new >> undici.Response<"hello">;
log >> "body: " + await response.text<>;
log >> "mime: " + undici.parseMIMEType<"application/json; charset=utf-8">.type;
```

Запуск:

```bash
npx kuza run kuza/integrations/undici/undici.kuza
```

Ожидаемый вывод:

```text
body: hello
mime: application
```

## Ограничения

- Проверена версия 8.14.1; реальный HTTP-запрос к серверу не выполнялся.
- Dispatcher и Pool не проверялись.
- Реальный сетевой запрос не выполняется: пример проверяет Response и parseMIMEType без внешнего сервера.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| undici | 8.14.1 |
| Node.js | >= 20 |

## Проверка

- сгенерированный undici.kuza запускается через CLI с реальным undici 8.14.1
- Response.text() возвращает тело, parseMIMEType разбирает MIME-тип

## Диагностика

**Cannot find package 'undici'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
