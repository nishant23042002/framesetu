import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "msedge", headless: true });
for (const width of [375, 1024]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto("http://localhost:3100/", { waitUntil: "networkidle" });
  const data = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    tiles: document.querySelectorAll(".tile").length,
    visibleTiles: [...document.querySelectorAll(".tile")].filter(
      (x) => getComputedStyle(x).display !== "none",
    ).length,
    seventhTile: (() => {
      const x = document.querySelectorAll(".tile")[6];
      return { class: x?.className, display: x && getComputedStyle(x).display };
    })(),
    over: [...document.querySelectorAll("body *")]
      .filter((x) => {
        const b = x.getBoundingClientRect();
        return b.right > document.documentElement.clientWidth + 2 && b.width > 0;
      })
      .slice(0, 30)
      .map((x) => ({
        tag: x.tagName,
        cls: x.className?.toString().slice(0, 100),
        right: Math.round(x.getBoundingClientRect().right),
      })),
  }));
  console.log(width, JSON.stringify(data));
  await page.close();
}
await browser.close();
