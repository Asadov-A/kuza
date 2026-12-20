# ws + Kuza

**Статус:** `verified` · **Пакет:** `ws` · **Проверено с:** `8.23.4`

## Что это

WebSocket: WebSocket, WebSocketServer, Receiver, Sender.

## Зачем

Realtime-соединения без браузера.

## Установка

```bash
kuza integrate ws
npm install
```

Команда создаёт `kuza/integrations/ws/ws.kuza` и добавляет
`ws` в `package.json`.

Вручную:

```bash
npm install ws
```

## Использование

Пример (файл `kuza/integrations/ws/ws.kuza`):

```kuza
use "ws";
:server = new >> ws.WebSocketServer<{ port: 0 }>;
:port = server.address<>.port;
log >> "ws listening: " + (port > 0);
server.close<>;
```

Запуск:

```bash
npx kuza run kuza/integrations/ws/ws.kuza
```

Ожидаемый вывод:

```text
ws listening: true
```

## Ограничения

- Проверена версия 8.23.4; сервер/клиент-соединение не тестировалось.
- Протоколы (permessage-deflate) не проверялись.
- Проверено создание сервера на свободном порту и закрытие; клиентское соединение не тестировалось.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| ws | 8.23.4 |
| Node.js | >= 20 |

## Проверка

- сгенерированный ws.kuza запускается через CLI с реальным ws 8.23.4
- new WebSocketServer({ port: 0 }) слушает порт, address().port > 0, server.close() завершает работу

## Диагностика

**Cannot find package 'ws'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
