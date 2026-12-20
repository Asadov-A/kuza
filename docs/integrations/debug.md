# debug + Kuza

**Статус:** `verified` · **Пакет:** `debug` · **Проверено с:** `4.4.3`

## Что это

Namespace-логирование с включением через DEBUG.

## Зачем

Стандартный паттерн отладочных логов библиотек.

## Установка

```bash
kuza integrate debug
npm install
```

Команда создаёт `kuza/integrations/debug/debug.kuza` и добавляет
`debug` в `package.json`.

Вручную:

```bash
npm install debug
```

## Использование

Пример (файл `kuza/integrations/debug/debug.kuza`):

```kuza
use "debug";
:logger = debug.debug<"kuza:test">;
logger<"hello">;
log >> "debug namespace: " + logger.namespace;
```

Запуск:

```bash
npx kuza run kuza/integrations/debug/debug.kuza
```

Ожидаемый вывод:

```text
debug namespace: kuza:test
```

## Ограничения

- Проверена версия 4.4.3; форматирование сообщений и цвета не тестировались.
- Без переменной DEBUG логгер выключен; пример проверяет namespace, а не вывод.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| debug | 4.4.3 |
| Node.js | >= 20 |

## Проверка

- сгенерированный debug.kuza запускается через CLI с реальным debug 4.4.3
- logger.namespace = kuza:test, вызов logger без DEBUG не падает

## Диагностика

**Cannot find package 'debug'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
