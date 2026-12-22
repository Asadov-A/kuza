# Mobile app with a Kuza backend

**Scenario:** a mobile app (a Kuza PWA, or a native React Native/Expo, Flutter,
Android or iOS client) talks to an HTTP API written in Kuza.

**Status:** the Kuza backend (`route`/`respond`/`listen`) is verified. Kuza's
own mobile target is an installable **PWA foundation** (manifest, service
worker, mobile shell). Native mobile adapters are **not verified**: there are no
tests with Metro/Expo, Flutter or native clients. Capacitor is a `candidate`;
React Native/Expo and Flutter entries are `planned`. For those clients, HTTP +
JSON is the verified integration path.

## Principle

Kuza does not compile to Swift/Kotlin/Dart and does not ship native bindings.
A mobile client and Kuza communicate through **HTTP + JSON**, the verified
cross-language boundary.

```text
Mobile app (PWA / React Native / Flutter / native) --HTTP/JSON--> Kuza server (kuza serve)
```

## 1. Kuza backend

`server.kuza`:

```kuza
func health<> >> [
  respond >> <{ ok: true }, 200>;
];

func items<> >> [
  respond >> <{
    items: [
      { id: 1, title: "First" },
      { id: 2, title: "Second" }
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

Create a backend project and run it:

```bash
npx kuza new mobile-api --target backend
cd mobile-api
npm install
npx kuza serve server.kuza
```

For a mobile client on another origin/device, enable CORS:

```kuza
cors >> "*";
```

> `cors >> "*"` is suitable for development. In production specify the concrete
> origin or use a reverse proxy.

## 2. Kuza mobile PWA (verified foundation)

The simplest way to ship a mobile UI with a Kuza backend is the PWA target:

```bash
npx kuza new pocket-app --target mobile
cd pocket-app
npm install
npm run dev
npm run build
```

It creates an installable app shell with `public/manifest.webmanifest`,
`public/sw.js` (cached shell, offline fallback) and a touch-friendly mobile
starter. It is a web app foundation, not an app-store package; see
[docs/mobile.md](../mobile.md) for exact coverage and limitations.

Call the API from `main.kuza` with `fetchJson`, `httpPost` or other HTTP
commands, and ensure the backend allows the PWA origin with `cors`.

## 3. React Native / Expo

```js
const BASE = "http://192.168.1.10:3000"; // your computer's LAN IP, not localhost on a phone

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

## 4. Flutter

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

Future<List<dynamic>> fetchItems() async {
  final res = await http.get(Uri.parse('http://192.168.1.10:3000/api/items'));
  if (res.statusCode != 200) throw Exception('API ${res.statusCode}');
  return jsonDecode(res.body)['items'];
}
```

## 5. Native Android / iOS

Use the standard HTTP client (OkHttp/URLSession) and the same JSON. Kuza does
not require a special SDK.

## Limitations

- No native bindings or SDK generation.
- Native clients are untested here; verify on your own device. The runnable
  example uses a Node HTTP client as a simulation, not an emulator/device test.
- Kuza HTTP handlers can be async (`async func` with `await`), but they still
  run in Kuza's Node.js server runtime.
- `localhost` on a phone means the phone itself, not your computer; use a LAN
  IP or a tunnel.
- No built-in authentication: add tokens and headers yourself.
- The PWA foundation includes offline app-shell caching, not offline data sync,
  push notifications, native APIs or app store packaging.

## Troubleshooting

**`Network request failed`** - the phone cannot reach the host. Check the IP,
firewall and that the server listens on the right interface.

**CORS error (Expo web / PWA)** - add `cors` in `server.kuza` with the correct
origin.

**Empty `requestBody`** - the client did not send `Content-Type:
application/json` or a body. Check the request.

**Slow or timing out** - mobile network latency; add timeouts on the client.

## Related

- [Mobile and PWA](../mobile.md)
- [Shared data contracts](shared-data-contracts.md)
- [Vue frontend with Kuza backend](vue-frontend-kuza-backend.md)
- [Integration catalog](README.md)

## Runnable example

The mobile-like HTTP/JSON client in
`examples/monorepo-shared-contract/apps/mobile` is checked by
`packages/cli/tests/ecosystem.test.ts`. It simulates a client in Node.js and is
not a device or emulator test.
