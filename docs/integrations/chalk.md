# Chalk + Kuza

**Статус:** `verified` · **Пакет:** `chalk` · **Проверено с:** `6.0.1`

## Что это

Цветная выводка терминала: chalk.green/red/blue и др.

## Зачем

Утилита для CLI-выводов; проверяет ESM-импорт без default-экспорта.

## Установка

```bash
kuza integrate chalk
npm install
```

Команда создаёт `kuza/integrations/chalk/chalk.kuza` и добавляет
`chalk` в `package.json`.

Вручную:

```bash
npm install chalk
```

## Использование

Пример (файл `kuza/integrations/chalk/chalk.kuza`):

```kuza
use "chalk";
:style = new >> chalk.Chalk<>;
log >> "chalk: " + style.green<"ok">;
log >> "bold: " + style.bold<"b">;
```

Запуск:

```bash
npx kuza run kuza/integrations/chalk/chalk.kuza
```

Ожидаемый вывод:

```text
chalk: ok
bold: b
```

## Ограничения

- Проверена версия 6.0.1; старая chalk 4.x не тестировалась.
- ANSI-коды добавляются только если терминал поддерживает цвет (NO_COLOR отключает их).
- chalk 6 — ESM-пакет: методы цвета живут на экземпляре Chalk, а не на namespace, поэтому используется `new >> chalk.Chalk<>`.
- При поддержке цвета вывод содержит ANSI-коды; тест запускается с NO_COLOR=1.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| chalk | 6.0.1 |
| Node.js | >= 20 |

## Проверка

- сгенерированный chalk.kuza запускается через CLI с реальным chalk 6.0.1
- green и bold возвращают текст (без ANSI при NO_COLOR=1)

## Диагностика

**Cannot find package 'chalk'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
