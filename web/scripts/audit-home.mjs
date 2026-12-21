import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const browser = await chromium.launch({ channel: "msedge", headless: true });
await mkdir("test-results/home-audit", { recursive: true });
try {
  for (const width of [375, 430, 768, 1024, 1440]) {
    for (const theme of ["light", "dark"]) {
      const page = await browser.newPage({ viewport: { width, height: 812 } });
      await page.addInitScript((t) => localStorage.setItem("fs-theme", t), theme);
      await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
      const data = await page.evaluate(() => {
        const box = (element) => {
          const b = element?.getBoundingClientRect();
          return b
            ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }
            : null;
        };
        const sections = ["top", "feed", "categories", "styles", "creators", "locations", "how", "trust"];
        return {
          viewport: innerWidth,
          documentWidth: document.documentElement.scrollWidth,
          sections: Object.fromEntries(sections.map((id) => [id, box(document.getElementById(id))])),
          deck: box(document.querySelector(".deck")),
          deckControls: box(document.querySelector(".dctl")),
          tabBar: box(document.querySelector('nav[aria-label="Quick links"]')),
          shortTargets: [...document.querySelectorAll("main button, main a")]
            .filter((el) => {
              const b = el.getBoundingClientRect();
              return b.width && b.height && (b.width < 44 || b.height < 44);
            })
            .slice(0, 12)
            .map((el) => ({
              label: el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 30),
              box: box(el),
            })),
        };
      });
      if (width <= 430) {
        await page.screenshot({ path: `test-results/home-audit/first-${width}-${theme}.png` });
        for (const id of ["feed", "categories", "styles", "creators", "locations", "how", "trust"]) {
          await page.locator(`#${id}`).scrollIntoViewIfNeeded();
          await page.waitForTimeout(450);
          await page
            .locator(`#${id}`)
            .screenshot({ path: `test-results/home-audit/${id}-${width}-${theme}.png` });
        }
      }
      console.log(JSON.stringify({ width, theme, ...data }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
