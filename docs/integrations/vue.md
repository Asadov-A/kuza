# Vue + Kuza

**Статус:** `verified` · **Пакет:** `vue` · **Проверено с:** `3.5.48`

## Что это

Vue 3: reactive, computed, createApp, createSSRApp и др.

## Зачем

Фронтенд-библиотека для компонентов и реактивных вычислений.

## Установка

```bash
kuza integrate vue
npm install
```

Команда создаёт `kuza/integrations/vue/vue.kuza` и добавляет
`vue` в `package.json`.

Вручную:

```bash
npm install vue
```

## Использование

Пример (файл `kuza/integrations/vue/vue.kuza`):

```kuza
use "vue";
:state = vue.reactive<{ count: 1 }>;
state.count = 2;
log >> "count: " + state.count;
log >> "reactive: " + vue.isReactive<state>;
```

Запуск:

```bash
npx kuza run kuza/integrations/vue/vue.kuza
```

Ожидаемый вывод:

```text
count: 2
reactive: true
```

## Ограничения

- Проверена версия 3.5.48; SSR через createSSRApp требует vue/server-renderer.
- Компоненты и макеты не проверялись.
- Компоненты/шаблоны Vue не проверялись: пример работает с реактивным API в Node.

## Совместимость версий

| Компонент | Проверено |
| --- | --- |
| Kuza | 0.5.x |
| vue | 3.5.48 |
| Node.js | >= 20 |

## Проверка

- сгенерированный vue.kuza запускается через CLI с реальным vue 3.5.48
- reactive-объект обновляется, isReactive возвращает true

## Диагностика

**Cannot find package 'vue'** — пакет не установлен. Выполните `npm install`.

## Связанное

- [Каталог интеграций](README.md)
