import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

/**
 * Takes the 16 M2a review screenshots in Microsoft Edge, from a production build. Start the build on
 * port 3100 first (pnpm exec next start --port 3100), then run `node scripts/capture-m2a.mjs`.
 * The saved pictures are review artifacts, never input photos for the website.
 */
const base = process.env.M2A_BASE_URL || "http://localhost:3100";
const out = resolve("..", "docs", "m2a-screenshots");
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [375, 768, 1024, 1440]) {
    for (const theme of ["light", "dark"]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      });
      await context.addInitScript((t) => localStorage.setItem("fs-theme", t), theme);
      const page = await context.newPage();
      for (const [name, path] of [
        ["home", "/"],
        ["about", "/about"],
      ]) {
        const response = await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
        if (response?.status() !== 200) throw new Error(`${path}: ${response?.status()}`);
        const file = resolve(out, `${name}-${width}-${theme}.png`);
        await page.screenshot({ path: file, fullPage: true, animations: "disabled" });
        if (name === "home" && (width === 375 || width === 1024)) {
          await page.locator("#locations").screenshot({
            path: resolve(out, `locations-${width}-${theme}.png`),
            animations: "disabled",
          });
        }
        const info = await page.evaluate(() => ({
          horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          heading: document.querySelector("main h1")?.textContent,
        }));
        console.log(`${name} ${width} ${theme}: ${file} ${JSON.stringify(info)}`);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}
