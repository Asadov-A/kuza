# Cheerio + Kuza

**Статус:** `verified` · **Пакет:** `cheerio` · **Проверено с:** `1.2.0`

## Что это

jQuery-подобный парсинг HTML: load, селекторы, length.

## Зачем

Разбор HTML без браузера.

## Установка

```bash
kuza integrate cheerio
npm install
```

Команда создаёт `kuza/integrations/cheerio/cheerio.kuza` и добавляет
`cheerio` в `package.json`.

Вручную:

```bash
npm install cheerio
```

## Использование

Пример (файл `kuza/integrations/cheerio/cheerio.kuza`):

```kuza
use "cheerio";
:document = cheerio.load<"<ul><li>a</li><li>b</li></ul>">;
log >> "items: " + document<"li">.length;
```

Запуск:

```bash
npx kuza run kuza/integrations/cheerio/cheerio.kuza
```

Ожидаемый вывод:

```text
items: 2
```

## Ограничения

- Проверена версия 1.2.0; изменение DOM и сериализация не тестировались.
- Проверен только простой HTML и селектор по тегу.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| cheerio | 1.2.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный cheerio.kuza запускается через CLI с реальным cheerio 1.2.0
- load + селектор li находят два элемента

## Диагностика

**Cannot find package 'cheerio'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
