import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const width of [375, 430, 768, 1024, 1440]) {
    for (const theme of ["light", "dark"]) {
      const page = await browser.newPage({ viewport: { width, height: 812 } });
      await page.addInitScript((value) => localStorage.setItem("fs-theme", value), theme);
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth,
        deck: Math.round(document.querySelector(".deck")?.getBoundingClientRect().width ?? 0),
        hero: Math.round(document.getElementById("top")?.getBoundingClientRect().height ?? 0),
        how: Math.round(document.getElementById("how")?.getBoundingClientRect().height ?? 0),
      }));
      if (layout.overflow || errors.length)
        throw new Error(`${width} ${theme}: ${JSON.stringify({ layout, errors })}`);

      if (width === 375) {
        const category = page.locator(".cat button").first();
        const categoryName = (await category.getAttribute("aria-label"))
          .replace(/^See /, "")
          .replace(/ work in the inspiration feed$/, "");
        await category.click();
        if (
          !(await page
            .locator("#feed .chips button[aria-pressed='true']")
            .filter({ hasText: categoryName })
            .count())
        ) {
          throw new Error("Category did not select a feed filter");
        }
        const styleName = await page.locator(".scard .nm").first().innerText();
        await page.locator(".scard button").first().click();
        await page.waitForTimeout(150);
        if ((await page.locator(".dcard.on .n").innerText()) !== styleName)
          throw new Error("Style preview did not reach the deck");
        const expand = page.locator(".enq-expand");
        if ((await expand.getAttribute("aria-expanded")) !== "false")
          throw new Error("Sample fields started open");
        await expand.click();
        if ((await expand.getAttribute("aria-expanded")) !== "true")
          throw new Error("Sample fields did not open");
        await page.locator("#top input[role='combobox']").fill("Bridal");
        await page
          .locator(".sug [role='option']")
          .first()
          .dispatchEvent("pointerdown", { pointerType: "touch" });
        if (
          !(await page.locator("#top input[role='combobox']").inputValue()).toLowerCase().includes("bridal")
        ) {
          throw new Error("Touch suggestion did not fill the search box");
        }
      }
      console.log(JSON.stringify({ width, theme, ...layout, errors }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
