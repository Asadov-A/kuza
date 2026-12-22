import { formatPrice, normalizeCents } from "../../packages/contracts/src/pricing.js";

// Simulation of a mobile client: the same HTTP/JSON contract as the web app.
// This is NOT a test on a real device or emulator.
const apiUrl = process.env.API_URL ?? "http://127.0.0.1:3000";
const response = await fetch(`${apiUrl}/api/price/1900`, {
  headers: { "user-agent": "KuzaMobile/1.0", accept: "application/json" },
});
const payload = await response.json();
console.log(JSON.stringify({ local: formatPrice(normalizeCents("1900")), remote: payload.label, cents: payload.cents }));
