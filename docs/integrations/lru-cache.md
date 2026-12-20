# lru-cache + Kuza

**Статус:** `verified` · **Пакет:** `lru-cache` · **Проверено с:** `11.6.3`

## Что это

LRU-кэш: new LRUCache, set/get/has, вытеснение.

## Зачем

Кэширование без внешнего сервиса.

## Установка

```bash
kuza integrate lru-cache
npm install
```

Команда создаёт `kuza/integrations/lru-cache/lru-cache.kuza` и добавляет
`lru-cache` в `package.json`.

Вручную:

```bash
npm install lru-cache
```

## Использование

Пример (файл `kuza/integrations/lru-cache/lru-cache.kuza`):

```kuza
use "lru-cache";
:cache = new >> lru_cache.LRUCache<{ max: 2 }>;
cache.set<"a", 1>;
cache.set<"b", 2>;
cache.set<"c", 3>;
log >> "a evicted: " + (cache.has<"a"> == false);
log >> "c: " + cache.get<"c">;
```

Запуск:

```bash
npx kuza run kuza/integrations/lru-cache/lru-cache.kuza
```

Ожидаемый вывод:

```text
a evicted: true
c: 3
```

## Ограничения

- Проверена версия 11.6.3; TTL, sizeCalculation и dispose-хуки не тестировались.
- Проверено только вытеснение по max.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| lru-cache | 11.6.3 |
| Node.js | >= 20 |

## Проверка

- сгенерированный lru-cache.kuza запускается через CLI с реальным lru-cache 11.6.3
- при max=2 третий set вытесняет первый ключ, get возвращает значение

## Диагностика

**Cannot find package 'lru-cache'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
