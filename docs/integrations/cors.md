# cors + Kuza

**Статус:** `verified` · **Пакет:** `cors` · **Проверено с:** `2.8.6`

## Что это

Express-приложение: cors() добавляет CORS-middleware.

## Зачем

Backend-сценарий: CORS без написания middleware вручную.

## Установка

```bash
kuza integrate cors
npm install
```

Команда создаёт `kuza/integrations/cors/cors.kuza` и добавляет
`cors` в `package.json`.

Вручную:

```bash
npm install cors
```

## Использование

Пример (файл `kuza/integrations/cors/cors.kuza`):

```kuza
use "cors" as corsMiddleware;
:middleware = corsMiddleware<>;
log >> "cors: " + typeof >> middleware;
```

Запуск:

```bash
npx kuza run kuza/integrations/cors/cors.kuza
```

Ожидаемый вывод:

```text
cors: function
```

## Ограничения

- Проверена версия 2.8.6; preflight-запросы не тестировались.
- Опции origin/credentials проверены только частично.
- Имя `cors` совпадает со встроенной командой языка, поэтому импорт идёт через `use "cors" as corsMiddleware`.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| cors | 2.8.6 |
| Node.js | >= 20 |

## Проверка

- сгенерированный cors.kuza запускается через CLI с реальным cors 2.8.6
- cors() возвращает функцию-middleware

## Диагностика

**Cannot find package 'cors'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
