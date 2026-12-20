import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { formatPrice, normalizeCents } from "../../packages/contracts/src/pricing.js";

const apiUrl = process.env.API_URL ?? "http://127.0.0.1:3000";
const response = await fetch(`${apiUrl}/api/price/1900`);
const payload = await response.json();

const App = {
  render() {
    return h("span", { class: "price" }, `Vue: ${formatPrice(normalizeCents("1900"))}`);
  },
};

console.log(await renderToString(createSSRApp(App)));
console.log(`api: ${payload.label}`);
