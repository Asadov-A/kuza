# Мобильное приложение + Kuza-бэкенд

**Сценарий:** мобильное приложение (React Native/Expo, Flutter, нативный
Android/iOS, Kotlin Multiplatform) обращается к HTTP API на Kuza.

**Статус:** Kuza-бэкенд — существующая часть Kuza (`route`/`respond`/`listen`).
Мобильные адаптеры **не проверялись**: нет тестов с Metro/Expo, Flutter или
нативными клиентами. Это рецепт HTTP-интеграции, а не обещание совместимости.
В каталоге соответствующие записи имеют статус `planned`.

## Принцип

Kuza не компилируется в Swift/Kotlin/Dart и не делает нативных биндингов.
Мобильное приложение и Kuza общаются по **HTTP + JSON** — единственному
проверенному механизму межъязыковой интеграции.

```text
Mobile app ──HTTP/JSON──▶ Kuza server (kuza serve)
```

## 1. Kuza-бэкенд

`server.kuza`:

```kuza
func health<> >> [
  respond >> <{ ok: true }, 200>;
];

func items<> >> [
  respond >> <{
    items: [
      { id: 1, title: "Первый" },
      { id: 2, title: "Второй" }
    ]
  }, 200>;
];

func createItem<> >> [
  :body = requestBody;
  ?body.title != "" >> [
    respond >> <{ id: 3, title: body.title }, 201>;
  ] || [
    respond >> <{ error: "title required" }, 400>;
  ]
];

route >> <"GET", "/api/health", health>;
route >> <"GET", "/api/items", items>;
route >> <"POST", "/api/items", createItem>;
listen >> 3000;
```

```bash
kuza serve server.kuza
```

Для мобильного клиента на другом origin/устройстве включите CORS:

```kuza
cors >> "*";
```

> `cors >> "*"` подходит для разработки. В продакшене укажите конкретный
> origin или используйте reverse proxy.

## 2. React Native / Expo

```js
const BASE = "http://192.168.1.10:3000"; // IP машины, не localhost на телефоне

export async function fetchItems() {
  const res = await fetch(`${BASE}/api/items`);
  if (!res.ok) throw new Error(`API ${res.status}`);
  return (await res.json()).items;
}
```

```jsx
import { useEffect, useState } from "react";
import { FlatList, Text } from "react-native";
import { fetchItems } from "./api";

export function Items() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    fetchItems().then(setItems).catch(console.error);
  }, []);
  return <FlatList data={items} keyExtractor={(x) => String(x.id)} renderItem={({ item }) => <Text>{item.title}</Text>} />;
}
```

## 3. Flutter

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

Future<List<dynamic>> fetchItems() async {
  final res = await http.get(Uri.parse('http://192.168.1.10:3000/api/items'));
  if (res.statusCode != 200) throw Exception('API ${res.statusCode}');
  return jsonDecode(res.body)['items'];
}
```

## 4. Нативный Android / iOS

Используйте стандартный HTTP-клиент (OkHttp/URLSession) и тот же JSON. Kuza не
требует специального SDK.

## Ограничения

- Нет нативных биндингов и генерации SDK.
- Kuza-обработчики синхронные; асинхронные встроенные команды внутри `func`
  недоступны (см. `KUZA_LANGUAGE_DESIGN.md`).
- Мобильные клиенты не тестировались; проверяйте на своём устройстве.
- `localhost` на телефоне указывает на телефон, а не на компьютер: используйте
  IP в локальной сети или туннель.
- Нет встроенной аутентификации: добавляйте токены/заголовки самостоятельно.

## Диагностика

**`Network request failed`** — телефон не видит хост. Проверьте IP, firewall и
что сервер слушает не только `127.0.0.1`.

**CORS-ошибка (web-сборка Expo)** — добавьте `cors` в `server.kuza`.

**`requestBody` пустой** — клиент не отправил `Content-Type: application/json`
или тело. Проверьте запрос.

**Медленно/таймаут** — мобильная сеть; добавьте таймауты на клиенте.

## Связанное

- [Общие контракты данных](shared-data-contracts.md)
- [Vue-фронтенд + Kuza-бэкенд](vue-frontend-kuza-backend.md)
- [Каталог интеграций](README.md)

## Запускаемый пример

Mobile-подобный HTTP/JSON клиент выполняется в
`examples/monorepo-shared-contract/apps/mobile` и проверяется тестом
`packages/cli/tests/ecosystem.test.ts`. Это симуляция клиента, а не
устройство/эмулятор.
