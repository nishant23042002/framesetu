import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Screenshots of the header for docs/header-screenshots/. Run with the production server on port 3100
 * (APP_ENV=local pnpm exec next start --port 3100). Reduced motion is requested so every state is captured
 * settled (the logo drawn, the menu links in place), never mid-animation.
 */
const base = process.env.HEADER_BASE_URL || "http://localhost:3100";
const out = join(process.cwd(), "..", "docs", "header-screenshots");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "msedge", headless: true });

async function shot(name, { width, height, theme, path = "/", scroll = 0, act, clip }) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
    ...(width < 600 ? { hasTouch: true, isMobile: true } : {}),
  });
  const page = await context.newPage();
  await page.addInitScript((t) => localStorage.setItem("fs-theme", t), theme);
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  if (scroll) {
    await page.evaluate((y) => window.scrollTo(0, y), scroll);
    await page.waitForTimeout(500);
  }
  if (act) await act(page);
  await page.screenshot({ path: join(out, `${name}.png`), clip });
  await context.close();
  console.log("saved", name);
}

const top = (w, h = 150) => ({ x: 0, y: 0, width: w, height: h });
const open = (page) => page.locator("body > header").getByRole("button", { name: "Discover" }).click();

await shot("desktop-light-top", { width: 1440, height: 900, theme: "light" });
await shot("desktop-light-scrolled", { width: 1440, height: 900, theme: "light", scroll: 1500 });
await shot("desktop-dark-scrolled", { width: 1440, height: 900, theme: "dark", scroll: 1500 });
await shot("desktop-light-discover", {
  width: 1440,
  height: 900,
  theme: "light",
  act: async (page) => {
    await open(page);
    await page.waitForTimeout(700);
  },
});
await shot("desktop-dark-discover", {
  width: 1440,
  height: 900,
  theme: "dark",
  scroll: 900,
  act: async (page) => {
    await open(page);
    await page.waitForTimeout(700);
  },
});
await shot("desktop-light-search", {
  width: 1440,
  height: 900,
  theme: "light",
  scroll: 900,
  act: async (page) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);
  },
});
await shot("tablet-light-menu", {
  width: 768,
  height: 1024,
  theme: "light",
  act: async (page) => {
    await page.locator("body > header").getByRole("button", { name: "Menu" }).click();
    await page.waitForTimeout(1900);
  },
});
await shot("tablet-landscape-dark-menu", {
  width: 1024,
  height: 768,
  theme: "dark",
  act: async (page) => {
    await page.locator("body > header").getByRole("button", { name: "Menu" }).click();
    await page.waitForTimeout(1900);
  },
});
await shot("phone-small-light-menu", {
  width: 320,
  height: 640,
  theme: "light",
  act: async (page) => {
    await page.locator("body > header").getByRole("button", { name: "Menu" }).click();
    await page.waitForTimeout(1900);
  },
});
await shot("phone-dark-closed", { width: 375, height: 812, theme: "dark", clip: top(375, 120) });
await shot("phone-dark-menu", {
  width: 375,
  height: 812,
  theme: "dark",
  act: async (page) => {
    await page.locator("body > header").getByRole("button", { name: "Menu" }).click();
    await page.waitForTimeout(1900);
  },
});
await shot("phone-light-search", {
  width: 375,
  height: 812,
  theme: "light",
  act: async (page) => {
    await page.locator("body > header").getByRole("button", { name: "Menu" }).click();
    await page.waitForTimeout(900);
    await page.getByRole("button", { name: "Search styles, services or towns" }).click();
    await page.waitForTimeout(600);
  },
});

await browser.close();
