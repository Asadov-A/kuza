# RxJS + Kuza

**Статус:** `verified` · **Пакет:** `rxjs` · **Проверено с:** `7.8.2`

## Что это

Потоки: of, subscribe, observable-операторы.

## Зачем

Реактивные потоки данных в Kuza-модулях.

## Установка

```bash
kuza integrate rxjs
npm install
```

Команда создаёт `kuza/integrations/rxjs/rxjs.kuza` и добавляет
`rxjs` в `package.json`.

Вручную:

```bash
npm install rxjs
```

## Использование

Пример (файл `kuza/integrations/rxjs/rxjs.kuza`):

```kuza
use "rxjs";
:values = [];
:source = rxjs.of<1, 2, 3>;
:handler = (v) -> values.push<v>;
source.subscribe<handler>;
log >> "values: " + values.length;
```

Запуск:

```bash
npx kuza run kuza/integrations/rxjs/rxjs.kuza
```

Ожидаемый вывод:

```text
values: 3
```

## Ограничения

- Проверена версия 7.8.2; операторы (map/filter/mergeMap) не тестировались.
- Проверена синхронная подписка of/subscribe.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| rxjs | 7.8.2 |
| Node.js | >= 20 |

## Проверка

- сгенерированный rxjs.kuza запускается через CLI с реальным rxjs 7.8.2
- of + subscribe доставляет три значения в массив

## Диагностика

**Cannot find package 'rxjs'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
