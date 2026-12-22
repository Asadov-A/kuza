# .kuza-smoke

A small Kuza website: a counter, text, a documentation link and Tailwind
classes directly in `main.kuza`.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/index.html
```

Edit `main.kuza` and the `view App<> >> [...]` screen updates automatically;
manual `draw<>()` calls are no longer needed.
