# Zustand + Kuza

**Статус:** `verified` · **Пакет:** `zustand` · **Проверено с:** `5.1.0`

## Что это

Хранилище: create, useStore, createStore.

## Зачем

Стандартное решение для client-состояния.

## Установка

```bash
kuza integrate zustand
npm install
```

Команда создаёт `kuza/integrations/zustand/zustand.kuza` и добавляет
`zustand` в `package.json`.

Вручную:

```bash
npm install zustand
```

## Использование

Пример (файл `kuza/integrations/zustand/zustand.kuza`):

```kuza
use "zustand";
:store = zustand.createStore<(set) -> ({ count: 0 })>;
log >> "state: " + store.getState<>.count;
```

Запуск:

```bash
npx kuza run kuza/integrations/zustand/zustand.kuza
```

Ожидаемый вывод:

```text
state: 0
```

## Ограничения

- Проверена версия 5.1.0; middleware и persist не проверялись.
- Тестировались только API create/useStore.
- React-хуки zustand не проверялись; пример использует ванильный createStore/getState.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| zustand | 5.1.0 |
| Node.js | >= 20 |

## Проверка

- сгенерированный zustand.kuza запускается через CLI с реальным zustand 5.1.0
- createStore создаёт хранилище, getState возвращает начальное состояние

## Диагностика

**Cannot find package 'zustand'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
