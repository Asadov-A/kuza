import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const base = process.env.KUZA_SITE_URL || "http://localhost:4173";
mkdirSync("artifacts", { recursive: true });
try {
  await page.goto(base);
  await page.getByRole("button", { name: "Add one" }).click();
  if (await page.locator("#counter-value").innerText() !== "1") throw new Error("Counter failed");
  await page.getByRole("button", { name: "Reset" }).click();
  if (await page.locator("#counter-value").innerText() !== "0") throw new Error("Counter reset failed");
  await page.getByRole("button", { name: "Next.js" }).click();
  if (!(await page.locator("#tech-detail").innerText()).includes("Verified")) throw new Error("Missing integration details");
  await page.getByRole("button", { name: "React", exact: true }).click();
  await page.screenshot({ path: "artifacts/landing.jpg", type: "jpeg", quality: 90, fullPage: true });
  await page.goto(base + "/installer.html");
  await page.waitForURL("**/docs.html#targets");
  await page.goto(base + "/docs.html");
  await page.locator("#q").fill("async");
  if (!(await page.locator("#search-status").innerText()).includes("match")) throw new Error("Search failed");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base);
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error("Mobile page overflows");
  await page.getByRole("button", { name: "NestJS" }).click();
  console.log("Landing, documentation redirect, search and mobile layout passed.");
} finally {
  await browser.close();
}
