# React + Kuza

**Статус:** `verified` · **Пакет:** `react` · **Проверено с:** `19.3.1`

## Что это

Интеграция позволяет вызывать **функции Kuza внутри существующего
React-приложения**. Kuza компилируется в ES-модуль
(`kuza build <file>.kuza --lib`), React импортирует функции как обычный JS и
рендерит результат. Компоненты остаются React-компонентами; Kuza не заменяет
JSX и не генерирует разметку React.

## Зачем

- Постепенно переносить бизнес-логику, форматирование и расчёты в `.kuza`.
- Не переписывать компоненты и не менять сборку приложения.
- Держать одну реализацию расчёта для React, Node.js и Kuza-страниц.

## Установка

```bash
kuza integrate react
npm install
```

Команда создаёт:

```text
kuza/integrations/react/pricing.kuza    функции Kuza
kuza/integrations/react/PricingBadge.mjs  React-обёртка
```

и добавляет `react` в `package.json` и скрипт `kuza:react`.

Вручную:

```bash
npm install react
```

## Настройка

Сборка функций Kuza в ES-модуль:

```bash
npm run kuza:react
# = kuza build kuza/integrations/react/pricing.kuza --lib
# → kuza/integrations/react/pricing.js
```

`--lib` экспортирует объявления `func`. Произвольные top-level значения не
экспортируются.

Требования:

- Node.js >= 20;
- React 19.x. Проверена версия `19.3.1`; React 18 не тестировался.

## Использование

`kuza/integrations/react/pricing.kuza`:

```kuza
func formatPrice<cents> >> [
  :value = cents / 100;
  return "$" + value.toFixed<2>;
]

func pricingLabel<plan, cents> >> [
  return plan + " - " + formatPrice<cents> + " / month";
]
```

`kuza/integrations/react/PricingBadge.mjs`:

```js
import React from "react";
import { pricingLabel } from "./pricing.js";

export function PricingBadge({ plan, cents }) {
  return React.createElement("span", { className: "kuza-price" }, pricingLabel(plan, cents));
}
```

Использование в приложении:

```jsx
import { PricingBadge } from "./kuza/integrations/react/PricingBadge.mjs";

export function Card() {
  return <PricingBadge plan="Pro" cents={1900} />;
}
```

Проверка без браузера (как в тесте):

```js
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PricingBadge } from "./kuza/integrations/react/PricingBadge.mjs";

console.log(renderToStaticMarkup(React.createElement(PricingBadge, { plan: "Pro", cents: 1900 })));
// <span class="kuza-price">Pro - $19.00 / month</span>
```

## Примеры

### Форматирование в списке

```jsx
import { formatPrice } from "./kuza/logic/pricing.js";

export function PriceList({ items }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>{item.name}: {formatPrice(item.cents)}</li>
      ))}
    </ul>
  );
}
```

### Постепенный перенос

1. Вынесите чистую функцию (расчёт, форматирование) в `.kuza`.
2. Соберите её `--lib`.
3. Импортируйте в компонент и сравните поведение.
4. Удалите старую JS-реализацию только после проверки.

## Ограничения

- В React импортируются только скомпилированные **функции** Kuza
  (`build --lib`), а не `view`-разметка.
- Kuza не генерирует JSX. Мост использует `React.createElement` или обычный JSX
  в вашем компоненте.
- `--lib` экспортирует объявления `func`; top-level значения не экспортируются.
- Проверено с React `19.3.1`; другие версии требуют отдельной проверки.
- Асинхронные функции Kuza требуют `await`/промисов на стороне React; см.
  ограничение асинхронности в `KUZA_LANGUAGE_DESIGN.md`.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| React | 19.3.1 |
| react-dom (для теста) | 19.3.1 |
| Node.js | >= 20 |

`kuza integrate react` ставит диапазон `^19.0.0`. React 18 не тестировался.

## Диагностика

**`Cannot find module './pricing.js'`** — сначала соберите функции:
`npm run kuza:react` (или `kuza build … --lib`).

**`pricingLabel is not a function`** — проверьте, что функция объявлена через
`func` (не top-level `:`), и что сборка прошла без ошибок.

**Сборка React не видит `.mjs`** — импортируйте файл с расширением
(`PricingBadge.mjs`) или настройте сборщик; Vite/Webpack обычно понимают
`.mjs` из коробки.

**Компонент рендерится пустым** — функция вернула `undefined`. Убедитесь, что в
Kuza есть `return`.

## Связанное

- [React в существующем проекте](react-existing-project.md)
- [Каталог интеграций](README.md)
