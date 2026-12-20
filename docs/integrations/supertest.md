# Supertest + Kuza

**Статус:** `verified` · **Пакет:** `supertest` · **Проверено с:** `7.3.2`

## Что это

HTTP-утверждения: request(app).get(path).expect(status).

## Зачем

Тесты API без запуска отдельного сервера.

## Установка

```bash
kuza integrate supertest
npm install
```

Команда создаёт `kuza/integrations/supertest/supertest.kuza` и добавляет
`supertest` в `package.json`.

Вручную:

```bash
npm install supertest
```

## Использование

Пример (файл `kuza/integrations/supertest/supertest.kuza`):

```kuza
use "express";
use "supertest";
:app = express<>;
:handler = (req, res) -> res.json<{ ok: true }>;
app.get<"/health", handler>;
:response = await supertest<app>.get<"/health">;
log >> "status: " + response.status;
```

Запуск:

```bash
npx kuza run kuza/integrations/supertest/supertest.kuza
```

Ожидаемый вывод:

```text
status: 200
```

## Ограничения

- Проверена версия 7.3.2; тесты с Express 5 не запускались.
- Фикстуры request не проверялись.
- Пример требует установленный express: supertest проверяет HTTP-приложение.
- Вложенные `>>` в аргументах не поддерживаются, поэтому обработчик маршрута вынесен в переменную.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| supertest | 7.3.2 |
| Node.js | >= 20 |

## Проверка

- сгенерированный supertest.kuza запускается через CLI с реальными supertest 7.3.2 и express 5.3.0
- await supertest(app).get("/health") получает ответ со статусом 200

## Диагностика

**Cannot find package 'supertest'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
