# Kuza-фронтенд + Express-бэкенд

**Сценарий:** Kuza собирает страницу (`dist/`), Express отдаёт статику и JSON
API, а расчёты живут в функциях Kuza.

**Статус:** `verified` — проверено с Express 5.3.0 и Kuza 0.5.x. См.
[express.md](express.md).

## Архитектура

```text
main.kuza ──kuza build──▶ dist/index.html ──┐
                                            ├─▶ Express (server.mjs)
kuza/logic/pricing.kuza ──build --lib──▶ pricing.js ┘   GET /api/price/:cents
                                                        GET /  → dist/index.html
```

- Kuza отвечает за страницу и чистые функции.
- Express отвечает за HTTP: маршруты, статику, коды ответов.
- Функции Kuza не знают про Express — их можно переиспользовать в React/Node.

## 1. Создайте проект

```bash
mkdir shop && cd shop
kuza new . --mode standard
npm install
kuza integrate express
npm install
```

## 2. Соберите функции

```bash
npm run kuza:express     # pricing.kuza → pricing.js
npx kuza build           # main.kuza → dist/
```

## 3. Запустите сервер

```bash
node kuza/integrations/express/server.mjs
# Kuza + Express on http://localhost:3000
```

Проверка:

```bash
curl http://localhost:3000/api/price/1900
# {"cents":1900,"label":"$19.00"}

curl -i http://localhost:3000/
# 200, HTML из dist/
```

## 4. Добавьте свои маршруты

```js
// server.mjs
import { pricingLabel } from "./pricing.js";

app.get("/api/plans/:plan/:cents", (req, res) => {
  const cents = Number(req.params.cents);
  if (!Number.isFinite(cents)) return res.status(400).json({ error: "invalid cents" });
  res.json({ label: pricingLabel(req.params.plan, cents) });
});
```

```kuza
// pricing.kuza
func pricingLabel<plan, cents> >> [
  :value = cents / 100;
  return plan + ": $" + value.toFixed<2>;
]
```

Пересоберите `npm run kuza:express` после изменения `.kuza`.

## 5. Продакшен

```bash
npm run kuza:express
npx kuza build
PORT=8080 node kuza/integrations/express/server.mjs
```

`dist/` раздаётся статикой, API — JSON. Для кеша/сжатия/HTTPS добавьте
стандартный reverse proxy (nginx, Caddy) перед Express.

## Ограничения

- Не поднимайте одновременно `kuza serve` и Express на одном порту: выберите
  один HTTP-слой.
- Шаблон — стартовая точка, а не полноценный роутер приложения.
- Обработчики Express асинхронные, но функции Kuza внутри синхронные.
- Express 4 не тестировался.

## Диагностика

**404 на `/`** — `dist/` не собран или сервер запущен из другого каталога.
Выполните `npx kuza build` из корня проекта.

**`Cannot find module './pricing.js'`** — не выполнен `npm run kuza:express`.

**`EADDRINUSE`** — смените `PORT`.

## Связанное

- [Express + Kuza](express.md)
- [Общие контракты данных](shared-data-contracts.md)
- [Каталог интеграций](README.md)

## Запускаемый пример

Реальный Express-сервер с Kuza-функциями и статикой проверяется тестом
`packages/cli/tests/integrations.test.ts` (`kuza integrate express`).
