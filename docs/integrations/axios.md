# Axios + Kuza

**Статус:** `verified` · **Пакет:** `axios` · **Проверено с:** `1.22.0`

## Что это

HTTP-клиент: getUri, isAxiosError, конфигурация запросов.

## Зачем

Самый распространённый HTTP-клиент; проверяет ESM/CJS interop и работу с конфигурацией.

## Установка

```bash
kuza integrate axios
npm install
```

Команда создаёт `kuza/integrations/axios/axios.kuza` и добавляет
`axios` в `package.json`.

Вручную:

```bash
npm install axios
```

## Использование

Пример (файл `kuza/integrations/axios/axios.kuza`):

```kuza
use "axios";
:config = { baseURL: "https://api.kuza.dev", url: "/users", params: { page: 2 } };
log >> "uri: " + axios.getUri<config>;
```

Запуск:

```bash
npx kuza run kuza/integrations/axios/axios.kuza
```

Ожидаемый вывод:

```text
uri: https://api.kuza.dev/users?page=2
```

## Ограничения

- Проверена версия 1.22.0; реальные HTTP-запросы не выполнялись (нет сети в тесте).
- Проверены getUri/isAxiosError; interceptors и отмена запросов не тестировались.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| axios | 1.22.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный axios.kuza запускается через CLI с реальным axios 1.22.0
- getUri собирает URL с baseURL, url и query-параметрами

## Диагностика

**Cannot find package 'axios'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
