import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { formatPrice, normalizeCents } from "../../packages/contracts/src/pricing.js";

const apiUrl = process.env.API_URL ?? "http://127.0.0.1:3000";
const response = await fetch(`${apiUrl}/api/price/1900`);
const payload = await response.json();

function PriceBadge({ label }) {
  return React.createElement("span", { className: "price" }, `React: ${label}`);
}

const cents = normalizeCents("1900");
console.log(renderToStaticMarkup(React.createElement(PriceBadge, { label: formatPrice(cents) })));
console.log(`api: ${payload.label}`);
