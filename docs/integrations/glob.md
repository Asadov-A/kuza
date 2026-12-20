# glob + Kuza

**Статус:** `verified` · **Пакет:** `glob` · **Проверено с:** `15.0.9`

## Что это

Поиск файлов по glob-паттернам: glob, globSync, Glob.

## Зачем

Резолвинг путей в CLI и скриптах.

## Установка

```bash
kuza integrate glob
npm install
```

Команда создаёт `kuza/integrations/glob/glob.kuza` и добавляет
`glob` в `package.json`.

Вручную:

```bash
npm install glob
```

## Использование

Пример (файл `kuza/integrations/glob/glob.kuza`):

```kuza
use "glob";
:files = glob.globSync<"package.json">;
log >> "found: " + files.length;
```

Запуск:

```bash
npx kuza run kuza/integrations/glob/glob.kuza
```

Ожидаемый вывод:

```text
found: 1
```

## Ограничения

- Проверена версия 15.0.9; кастомные опции (nodir, ignore) не тестировались.
- Пример ищет package.json в текущем каталоге; результат зависит от cwd проекта.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| glob | 15.0.9 |
| Node.js | >= 20 |

## Проверка

- сгенерированный glob.kuza запускается через CLI с реальным glob 15.0.9
- globSync находит package.json в корне проекта

## Диагностика

**Cannot find package 'glob'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
