# React в существующем проекте

**Сценарий:** у вас уже есть React-приложение (Vite, Next.js, CRA или своя
сборка), и вы хотите использовать Kuza для части логики, не переписывая
компоненты.

**Статус:** проверено на React 19.3.1 (см. [react.md](react.md)); конкретная
сборка вашего проекта (Vite/Next/Webpack) не тестировалась — проверьте импорт
`.js`-модуля в своей конфигурации.

## 1. Добавьте Kuza в проект

```bash
kuza new . --mode minimal     # только package.json + kuza-lang, без landing
npm install
```

`minimal` не создаёт страниц, docs или скриптов и не трогает ваши файлы. Если
хотите сразу пример интеграции:

```bash
kuza integrate react
```

## 2. Напишите функцию Kuza

`kuza/logic/pricing.kuza`:

```kuza
func formatPrice<cents> >> [
  :value = cents / 100;
  return "$" + value.toFixed<2>;
]

func discount<price, percent> >> [
  :factor = 1 - percent / 100;
  return price * factor;
]
```

Правила:

- экспортируются только `func`, поэтому оформляйте логику функциями;
- функции синхронные (без `wait`, `readFile`, `httpGet` внутри);
- `return` обязателен, если нужен результат.

## 3. Соберите ES-модуль

```bash
npx kuza build kuza/logic/pricing.kuza --lib
# → kuza/logic/pricing.js  (export function formatPrice ...)
```

Добавьте это в скрипты, чтобы не забывать:

```json
{
  "scripts": {
    "kuza:build": "kuza build kuza/logic/pricing.kuza --lib"
  }
}
```

## 4. Импортируйте в React

```jsx
import { formatPrice } from "./kuza/logic/pricing.js";

export function Price({ cents }) {
  return <span className="price">{formatPrice(cents)}</span>;
}
```

## 5. Проверьте

- Откройте компонент в браузере: значение совпадает с прежней реализацией.
- Прогоните существующие тесты компонента.
- Только после этого удаляйте старую JS-реализацию.

## Что важно

- **Не смешивайте `view` и React.** `view` — это Kuza-страница, а не React
  компонент. В React импортируйте функции.
- **Сборка.** Vite/Webpack обычно понимают сгенерированный `.js`. Если ваш
  проект требует `.mjs`, переименуйте импорт или настройте расширения.
- **Типы.** `kuza types <file.kuza>` генерирует консервативные `.d.ts`
  (функции, async-обёртки `Promise<...>`); для точных типов опишите их вручную
  рядом с импортом. Также есть анализ реального `.d.ts` установленного пакета:
  `kuza types --package <spec>`.
- **Next.js.** Серверные и клиентские границы не проверялись. Начните с
  клиентского компонента и чистых функций.

## Ограничения

- Проверена только связка React 19.3.1 + Node.js-импорт + `react-dom/server`.
- React 18 и конкретные сборщики требуют отдельной проверки.
- Асинхронные функции Kuza нельзя вызывать синхронно; используйте `.then` или
  JS-обёртку.

## Связанное

- [React + Kuza](react.md)
- [Каталог интеграций](README.md)

## Запускаемый пример

React SSR-клиент против Kuza-бэкенда выполняется в
`examples/monorepo-shared-contract/apps/web-react` и проверяется тестом
`packages/cli/tests/ecosystem.test.ts`.
