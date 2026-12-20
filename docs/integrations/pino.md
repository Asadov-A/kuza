# Pino + Kuza

**Статус:** `verified` · **Пакет:** `pino` · **Проверено с:** `10.4.0`

## Что это

Структурированные JSON-логи: pino(), info/warn/error.

## Зачем

Логирование backend без printf-форматирования.

## Установка

```bash
kuza integrate pino
npm install
```

Команда создаёт `kuza/integrations/pino/pino.kuza` и добавляет
`pino` в `package.json`.

Вручную:

```bash
npm install pino
```

## Использование

Пример (файл `kuza/integrations/pino/pino.kuza`):

```kuza
use "pino";
:logger = pino.pino<{ level: "silent" }>;
logger.info<"hidden">;
log >> "pino level: " + logger.level;
```

Запуск:

```bash
npx kuza run kuza/integrations/pino/pino.kuza
```

Ожидаемый вывод:

```text
pino level: silent
```

## Ограничения

- Проверена версия 10.4.0; транспорт в файл/stdout не проверялся.
- Форматирование message не тестировалось.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| pino | 10.4.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный pino.kuza запускается через CLI с реальным pino 10.4.0
- logger.level отражает переданную конфигурацию, info не падает

## Диагностика

**Cannot find package 'pino'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
