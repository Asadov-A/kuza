# Monorepo: общий контракт, Kuza-бэкенд, React/Vue/mobile

Реальный запускаемый пример: один контракт на Kuza используется
Kuza-бэкендом, React-фронтендом (SSR), Vue-фронтендом (SSR) и
mobile-подобным клиентом.

## Структура

```
packages/contracts/src/pricing.kuza   общий контракт (normalizeCents, formatPrice)
apps/api/server.kuza                 Kuza HTTP API (/api/price/:cents)
apps/web-react/render.mjs            React 19 SSR-клиент
apps/web-vue/render.mjs              Vue 3 SSR-клиент
apps/mobile/client.mjs               мобильный клиент (симуляция, не устройство)
```

## Установка

Из корня monorepo Kuza:

```bash
npm install
node packages/cli/dist/index.js build examples/monorepo-shared-contract/packages/contracts/src/pricing.kuza --lib
```

Или внутри примера (если `kuza` доступен в PATH):

```bash
npm run build:contract
```

## Запуск

Терминал 1 — API:

```bash
PORT=3000 node packages/cli/dist/index.js serve examples/monorepo-shared-contract/apps/api/server.kuza
```

Терминал 2 (из каталога примера):

```bash
API_URL=http://127.0.0.1:3000 node apps/web-react/render.mjs
API_URL=http://127.0.0.1:3000 node apps/web-vue/render.mjs
API_URL=http://127.0.0.1:3000 node apps/mobile/client.mjs
```

Windows PowerShell:

```powershell
$env:PORT="3000"; node ..\..\packages\cli\dist\index.js serve apps\api\server.kuza
$env:API_URL="http://127.0.0.1:3000"; node apps\web-react\render.mjs
```

## Проверка

```bash
node packages/cli/dist/index.js run  # не нужен
npx vitest run packages/cli/tests/ecosystem.test.ts
```

Автотест собирает контракт, поднимает Kuza-сервер на свободном порту,
проверяет `/api/price/1900`, запускает React/Vue/mobile-клиенты и сравнивает
вывод.

## Ограничения

- Mobile-клиент — это Node-скрипт с HTTP/JSON, а **не** тест на устройстве
  или эмуляторе.
- React/Vue рендерятся на сервере (`renderToStaticMarkup` /
  `renderToString`); браузерный гидрат не проверяется.
