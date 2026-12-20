# Koa + Kuza

**Статус:** `verified` · **Пакет:** `koa` · **Проверено с:** `3.3.1`

## Что это

Минималистичный HTTP-фреймворк: new Koa, listen, middleware.

## Зачем

Backend-сценарий с классом-конструктором.

## Установка

```bash
kuza integrate koa
npm install
```

Команда создаёт `kuza/integrations/koa/koa.kuza` и добавляет
`koa` в `package.json`.

Вручную:

```bash
npm install koa
```

## Использование

Пример (файл `kuza/integrations/koa/koa.kuza`):

```kuza
use "koa";
:app = new >> koa<>;
:server = app.listen<0>;
:port = server.address<>.port;
log >> "koa port: " + (port > 0);
server.close<>;
```

Запуск:

```bash
npx kuza run kuza/integrations/koa/koa.kuza
```

Ожидаемый вывод:

```text
koa port: true
```

## Ограничения

- Проверена версия 3.3.1; middleware и маршруты не тестировались.
- Сервер слушает свободный порт и сразу закрывается в тесте.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| koa | 3.3.1 |
| Node.js | >= 20 |

## Проверка

- сгенерированный koa.kuza запускается через CLI с реальной koa 3.3.1
- new Koa + listen(0) открывает порт, close завершает сервер

## Диагностика

**Cannot find package 'koa'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
