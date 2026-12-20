# Ramda + Kuza

**Статус:** `verified` · **Пакет:** `ramda` · **Проверено с:** `0.32.0`

## Что это

Функциональные утилиты: sum, uniq, map и каррирование.

## Зачем

Функциональный стиль без мутаций.

## Установка

```bash
kuza integrate ramda
npm install
```

Команда создаёт `kuza/integrations/ramda/ramda.kuza` и добавляет
`ramda` в `package.json`.

Вручную:

```bash
npm install ramda
```

## Использование

Пример (файл `kuza/integrations/ramda/ramda.kuza`):

```kuza
use "ramda";
log >> "sum: " + ramda.sum<[1, 2, 3]>;
log >> "uniq: " + ramda.uniq<[1, 1, 2]>.length;
```

Запуск:

```bash
npx kuza run kuza/integrations/ramda/ramda.kuza
```

Ожидаемый вывод:

```text
sum: 6
uniq: 2
```

## Ограничения

- Проверена версия 0.32.0; каррированные вызовы с плейсхолдером не тестировались.
- Проверены sum/uniq; трансформеры и lenses не проверялись.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| ramda | 0.32.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный ramda.kuza запускается через CLI с реальной ramda 0.32.0
- sum и uniq возвращают ожидаемые значения

## Диагностика

**Cannot find package 'ramda'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
