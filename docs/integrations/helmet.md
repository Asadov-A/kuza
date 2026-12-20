# Helmet + Kuza

**Статус:** `verified` · **Пакет:** `helmet` · **Проверено с:** `9.0.0`

## Что это

Заголовки безопасности: helmet() для Express.

## Зачем

Security-хедер для backend; проверяет набор заголовков.

## Установка

```bash
kuza integrate helmet
npm install
```

Команда создаёт `kuza/integrations/helmet/helmet.kuza` и добавляет
`helmet` в `package.json`.

Вручную:

```bash
npm install helmet
```

## Использование

Пример (файл `kuza/integrations/helmet/helmet.kuza`):

```kuza
use "helmet";
:middleware = helmet<>;
log >> "helmet: " + typeof >> middleware;
```

Запуск:

```bash
npx kuza run kuza/integrations/helmet/helmet.kuza
```

Ожидаемый вывод:

```text
helmet: function
```

## Ограничения

- Проверена версия 9.0.0; старая helmet 4.x не тестировалась.
- Некоторые заголовки (CSP) не применялись в тесте.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| helmet | 9.0.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный helmet.kuza запускается через CLI с реальным helmet 9.0.0
- helmet() возвращает функцию-middleware

## Диагностика

**Cannot find package 'helmet'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
