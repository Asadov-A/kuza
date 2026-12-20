# Vue-фронтенд + Kuza-бэкенд

**Сценарий:** Vue-приложение обращается к HTTP API, написанному на Kuza
(`kuza serve`), по JSON-контракту.

**Статус:** Kuza-бэкенд (`route`/`respond`/`listen`) — существующая и
проверенная часть Kuza. **Vue-адаптер не проверялся**: нет теста с настоящим
Vue. Считайте это рецептом, а не гарантией совместимости. В каталоге Vue имеет
статус `candidate`.

## Что проверено, а что нет

| Часть | Статус |
| --- | --- |
| Kuza `serve`, `route`, `respond`, `param`, `query` | проверено (стабилизация) |
| JSON-контракт Kuza → клиент | проверено на уровне HTTP |
| Vue-клиент (fetch, компоненты) | не проверялось адаптером |
| Vue-сборка с импортом Kuza-функций | не проверялось |

Если нужна проверенная связка «Kuza-логика в JS-фронтенде», используйте
[React-интеграцию](react.md) — там есть реальный тест. Vue использует тот же
принцип `build --lib`, но теста пока нет.

## 1. Kuza-бэкенд

`server.kuza`:

```kuza
func listPlans<> >> [
  respond >> <{
    plans: [
      { id: "basic", price: 900 },
      { id: "pro", price: 1900 }
    ]
  }, 200>;
];

func planById<> >> [
  :id = param >> "id";
  respond >> <{ id: id, price: 1900 }, 200>;
];

route >> <"GET", "/api/plans", listPlans>;
route >> <"GET", "/api/plans/:id", planById>;
listen >> 3000;
```

Запуск:

```bash
kuza serve server.kuza
```

Проверка:

```bash
curl http://localhost:3000/api/plans
curl http://localhost:3000/api/plans/pro
```

CORS для отдельного фронтенда:

```kuza
cors >> "http://localhost:5173";
```

## 2. Vue-клиент

`src/api/plans.js`:

```js
const BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:3000";

export async function fetchPlans() {
  const res = await fetch(`${BASE}/api/plans`);
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}
```

`src/components/Plans.vue`:

```vue
<script setup>
import { ref, onMounted } from "vue";
import { fetchPlans } from "../api/plans.js";

const plans = ref([]);
const error = ref("");

onMounted(async () => {
  try {
    plans.value = (await fetchPlans()).plans;
  } catch (e) {
    error.value = e.message;
  }
});
</script>

<template>
  <p v-if="error">Ошибка: {{ error }}</p>
  <ul v-else>
    <li v-for="plan in plans" :key="plan.id">{{ plan.id }} — {{ plan.price }}</li>
  </ul>
</template>
```

## 3. Альтернатива: Kuza-функции внутри Vue

Тот же контракт, что у React:

```bash
npx kuza build kuza/logic/pricing.kuza --lib
```

```js
// src/logic/pricing.js
import { formatPrice } from "../../kuza/logic/pricing.js";
export { formatPrice };
```

Это **не проверено** для Vue-сборки. Начните с HTTP-варианта, он проще и не
зависит от сборщика.

## Ограничения

- Vue-адаптер и Vue-сборка не тестировались.
- Kuza-сервер синхронный: обработчики не могут использовать `wait`,
  `readFile`, `httpGet` (см. `KUZA_LANGUAGE_DESIGN.md`).
- Нет генерации TypeScript-типов для ответов API.
- `cors` нужно настроить явно, если фронтенд на другом origin.

## Диагностика

**CORS-ошибка в браузере** — добавьте `cors >> "<origin>";` в `server.kuza`.

**`Failed to fetch`** — сервер не запущен или другой порт. Проверьте
`curl` и `VITE_API_BASE`.

**404 на `/api/...`** — маршрут объявлен после `listen` или опечатка в пути;
`route` должен быть до `listen`.

**Пустой JSON** — обработчик не вызвал `respond`.

## Связанное

- [Kuza-фронтенд + Express-бэкенд](kuza-frontend-express-backend.md)
- [Общие контракты данных](shared-data-contracts.md)
- [Каталог интеграций](README.md)

## Запускаемый пример

Vue SSR-клиент против Kuza-бэкенда выполняется в
`examples/monorepo-shared-contract/apps/web-vue` и проверяется тестом
`packages/cli/tests/ecosystem.test.ts`.
