# Hono + Kuza

**Статус:** `verified` · **Пакет:** `hono` · **Проверено с:** `5.0.3`

## Что это

Лёгкий веб-фреймворк: Hono, app.get, app.request.

## Зачем

Web-standard API без Node-специфики.

## Установка

```bash
kuza integrate hono
npm install
```

Команда создаёт `kuza/integrations/hono/hono.kuza` и добавляет
`hono` в `package.json`.

Вручную:

```bash
npm install hono
```

## Использование

Пример (файл `kuza/integrations/hono/hono.kuza`):

```kuza
use "hono";
:app = new >> hono.Hono<>;
:handler = (c) -> c.text<"hi">;
app.get<"/", handler>;
:res = await app.request<"/">;
log >> "status: " + res.status;
```

Запуск:

```bash
npx kuza run kuza/integrations/hono/hono.kuza
```

Ожидаемый вывод:

```text
status: 200
```

## Ограничения

- Проверена версия 5.0.3; middleware и параметры маршрута не тестировались.
- Запрос выполняется через app.request, без сетевого сервера.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| hono | 5.0.3 |
| Node.js | >= 20 |

## Проверка

- сгенерированный hono.kuza запускается через CLI с реальным hono 5.0.3
- маршрут GET / отвечает 200 через app.request

## Диагностика

**Cannot find package 'hono'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
