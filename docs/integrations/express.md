# Express + Kuza

**Статус:** `verified` · **Пакет:** `express` · **Проверено с:** `5.3.0`

## Что это

Интеграция добавляет Kuza в существующий Node/Express backend: функции Kuza
компилируются в ES-модуль (`kuza build <file>.kuza --lib`), Express импортирует
их в обработчиках и раздаёт статическую сборку Kuza (`dist/`).

## Зачем

- Использовать Kuza-логику (расчёты, форматирование, валидацию) в привычном
  Express-приложении.
- Отдавать Kuza-страницу через Express, не поднимая второй серверный рантайм.
- Держать одну реализацию функции для Express, React и Kuza-скриптов.

## Установка

```bash
kuza integrate express
npm install
```

Команда создаёт:

```text
kuza/integrations/express/pricing.kuza   функции Kuza
kuza/integrations/express/server.mjs     Express-сервер
```

и добавляет `express` в `package.json` и скрипт `kuza:express`.

Вручную:

```bash
npm install express
```

## Настройка

```bash
npm run kuza:express   # kuza build kuza/integrations/express/pricing.kuza --lib
npx kuza build         # опционально: собрать сайт в dist/
node kuza/integrations/express/server.mjs
```

Сервер слушает `PORT` (по умолчанию `3000`) и печатает
`Kuza + Express on http://localhost:3000`.

Требования:

- Node.js >= 20;
- Express 5.x. Проверена версия `5.3.0`; Express 4 не тестировался.

## Использование

`kuza/integrations/express/pricing.kuza`:

```kuza
func formatPrice<cents> >> [
  :value = cents / 100;
  return "$" + value.toFixed<2>;
]
```

`kuza/integrations/express/server.mjs` (упрощённо):

```js
import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { formatPrice } from "./pricing.js";

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(here, "../../..");
const app = express();

app.get("/api/price/:cents", (req, res) => {
  const cents = Number(req.params.cents);
  if (!Number.isFinite(cents)) return res.status(400).json({ error: "invalid cents" });
  res.json({ cents, label: formatPrice(cents) });
});

const dist = join(projectRoot, "dist");
if (existsSync(dist)) app.use(express.static(dist));
app.use((req, res) => res.status(404).json({ error: "not found" }));

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log("Kuza + Express on http://localhost:" + port));
```

Проверка:

```bash
curl http://localhost:3000/api/price/1900
# {"cents":1900,"label":"$19.00"}

curl -i http://localhost:3000/missing
# HTTP/1.1 404 ... {"error":"not found"}
```

## Примеры

### Kuza-функция в существующем роутере

```js
import express from "express";
import { pricingLabel } from "./kuza/logic/pricing.js";

const app = express();
app.get("/plans/:plan/:cents", (req, res) => {
  const cents = Number(req.params.cents);
  res.json({ label: pricingLabel(req.params.plan, cents) });
});
```

### Раздача собранного Kuza-сайта

```bash
npx kuza build      # dist/
node kuza/integrations/express/server.mjs
# GET / → dist/index.html
```

## Ограничения

- Нельзя смешивать Express и встроенный сервер Kuza (`kuza serve`) в одном
  процессе: выберите один HTTP-слой.
- Сгенерированный `server.mjs` — стартовый шаблон с JSON API и статикой, а не
  полноценный роутер приложения.
- Проверено с Express `5.3.0`; Express 4 и middleware-цепочки проекта не
  тестировались.
- Обработчики Express асинхронные, но функции Kuza внутри них должны быть
  синхронными (см. ограничение асинхронности в `KUZA_LANGUAGE_DESIGN.md`).

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| Express | 5.3.0 |
| Node.js | >= 20 |

`kuza integrate express` ставит диапазон `^5.0.0`. Express 4 не тестировался.

## Диагностика

**`Cannot find module './pricing.js'`** — сначала соберите функции:
`npm run kuza:express`.

**`EADDRINUSE`** — порт занят. Задайте другой:
`PORT=3001 node kuza/integrations/express/server.mjs`.

**404 на `/`** — `dist/` ещё не собран. Выполните `npx kuza build` или
используйте только API-роут.

**`express is not a function`** — используется несовместимый способ импорта.
Шаблон использует `import express from "express"` (ESM default), проверенный на
Express 5.

**Пустой ответ API** — функция Kuza не вернула значение. Проверьте `return` в
`.kuza` и пересоберите `--lib`.

## Связанное

- [Kuza-фронтенд + Express-бэкенд](kuza-frontend-express-backend.md)
- [Каталог интеграций](README.md)
