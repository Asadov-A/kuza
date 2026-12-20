# js-yaml + Kuza

**Статус:** `verified` · **Пакет:** `js-yaml` · **Проверено с:** `5.6.1`

## Что это

YAML: load/dump, схемы и ошибки разбора.

## Зачем

YAML-конфигурация в Node-проектах (в отличие от уже проверенного yaml).

## Установка

```bash
kuza integrate js-yaml
npm install
```

Команда создаёт `kuza/integrations/js-yaml/js-yaml.kuza` и добавляет
`js-yaml` в `package.json`.

Вручную:

```bash
npm install js-yaml
```

## Использование

Пример (файл `kuza/integrations/js-yaml/js-yaml.kuza`):

```kuza
use "js-yaml";
:data = js_yaml.load<"name: Kuza\nitems:\n  - 1\n  - 2">;
log >> "name: " + data.name + " items: " + data.items.length;
```

Запуск:

```bash
npx kuza run kuza/integrations/js-yaml/js-yaml.kuza
```

Ожидаемый вывод:

```text
name: Kuza items: 2
```

## Ограничения

- Проверена версия 5.6.1; dump и пользовательские схемы не тестировались.
- Многодокументные потоки не проверялись.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| js-yaml | 5.6.1 |
| Node.js | >= 20 |

## Проверка

- сгенерированный js-yaml.kuza запускается через CLI с реальным js-yaml 5.6.1
- load разбирает YAML-объект с массивом

## Диагностика

**Cannot find package 'js-yaml'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
