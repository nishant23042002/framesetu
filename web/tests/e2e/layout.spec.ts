import { expect, test, type Page } from "@playwright/test";

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe("shell layout", () => {
  for (const path of [
    "/",
    "/dev/styleguide",
    "/discover",
    "/c/photography",
    "/locations/alibag",
    "/creators/alibag/sahyadri-frames",
    "/trust",
    "/faq",
    "/contact",
    "/report",
    "/terms",
  ]) {
    test(`${path} has no sideways scrolling`, async ({ page }) => {
      await page.goto(path);
      expect(await noHorizontalScroll(page)).toBe(true);
    });
  }

  test("header and wordmark sizes follow the logo rules", async ({ page, isMobile }) => {
    await page.goto("/");
    const header = page.locator("body > header");
    const box = await header.boundingBox();
    expect(box?.height).toBeCloseTo(isMobile ? 60 : 76, 0); // the bar keeps this footprint, so nothing below it moves
    const wordmark = page.locator("body > header a[aria-label='FRAMESETU home'] svg");
    const w = await wordmark.boundingBox();
    expect(w?.width).toBeCloseTo(isMobile ? 148 : 244, 0);
  });

  test("the header stays at the top while scrolling the style guide", async ({ page }) => {
    await page.goto("/dev/styleguide");
    await page.evaluate(() => window.scrollTo(0, 1500));
    const top = await page.locator("body > header").evaluate((el) => el.getBoundingClientRect().top);
    expect(top).toBe(0);
  });

  test("the footer sits at the bottom even on a short page", async ({ page }) => {
    await page.goto("/");
    const { footerBottom, viewport } = await page.evaluate(() => ({
      footerBottom: document.querySelector("body > footer")!.getBoundingClientRect().bottom,
      viewport: window.innerHeight,
    }));
    expect(Math.round(footerBottom)).toBeGreaterThanOrEqual(viewport);
  });

  test("tap targets in the page header are at least 44px", async ({ page }) => {
    await page.goto("/");
    const buttons = page.locator("body > header").getByRole("button");
    const count = await buttons.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const b = await buttons.nth(i).boundingBox();
      // A hair of tolerance: while the header settles in it is moved by a fraction of a pixel.
      expect(b!.width).toBeGreaterThanOrEqual(43.99);
      expect(b!.height).toBeGreaterThanOrEqual(43.99);
    }
  });

  test("the header links only to built pages and sections", async ({ page }) => {
    await page.goto("/");
    const links = page.locator("body > header a[href^='/'], body > footer a[href^='/']");
    const hrefs = await links.evaluateAll((els) =>
      els.map((e) => (e as HTMLAnchorElement).getAttribute("href")),
    );
    const built = /^\/(#.*|(about|sign-in|join|discover|trust|faq|contact|report|terms|privacy|cookies)|c\/[a-z-]+|locations\/[a-z-]+)?$/;
    expect(hrefs.filter((h) => !built.test((h ?? "").split("?")[0]!))).toEqual([]);
    expect(hrefs).toContain("/about");
    expect(await page.locator("body > nav").count()).toBe(1);
  });

  test("every visible header and footer link returns 200", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page
      .locator("body > header a[href^='/'], body > footer a[href^='/'], body > nav a")
      .evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLAnchorElement).pathname))]);
    for (const path of hrefs) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
    }
  });
});
