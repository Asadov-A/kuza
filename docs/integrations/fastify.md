# Fastify + Kuza

**Статус:** `verified` · **Пакет:** `fastify` · **Проверено с:** `5.12.10`

## Что это

Быстрый HTTP-фреймворк: fastify(), routes, inject.

## Зачем

Backend-сервер с тестируемым in-process inject.

## Установка

```bash
kuza integrate fastify
npm install
```

Команда создаёт `kuza/integrations/fastify/fastify.kuza` и добавляет
`fastify` в `package.json`.

Вручную:

```bash
npm install fastify
```

## Использование

Пример (файл `kuza/integrations/fastify/fastify.kuza`):

```kuza
use "fastify";
:app = fastify.fastify<>;
:handler = (request, reply) -> reply.send<{ ok: true }>;
app.get<"/health", handler>;
:res = await app.inject<{ method: "GET", url: "/health" }>;
log >> "status: " + res.statusCode;
```

Запуск:

```bash
npx kuza run kuza/integrations/fastify/fastify.kuza
```

Ожидаемый вывод:

```text
status: 200
```

## Ограничения

- Проверена версия 5.12.10; плагины и схемы валидации не тестировались.
- Запросы выполняются через app.inject, без сетевого сервера.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| fastify | 5.12.10 |
| Node.js | >= 20 |

## Проверка

- сгенерированный fastify.kuza запускается через CLI с реальным fastify 5.12.10
- маршрут GET /health отвечает 200 через app.inject

## Диагностика

**Cannot find package 'fastify'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
