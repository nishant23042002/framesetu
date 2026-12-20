import { expect, test, type Page } from "@playwright/test";

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe("shell layout", () => {
  for (const path of ["/", "/dev/styleguide"]) {
    test(`${path} has no sideways scrolling`, async ({ page }) => {
      await page.goto(path);
      expect(await noHorizontalScroll(page)).toBe(true);
    });
  }

  test("header and wordmark sizes follow the logo rules", async ({ page, isMobile }) => {
    await page.goto("/");
    const header = page.locator("body > header");
    const box = await header.boundingBox();
    expect(box?.height).toBeCloseTo(isMobile ? 61 : 77, 0); // 60 / 76 plus the 1px bottom border
    const wordmark = page.locator("body > header a[aria-label='FRAMESETU home'] svg");
    const w = await wordmark.boundingBox();
    expect(w?.width).toBeCloseTo(isMobile ? 148 : 190, 0);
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
      expect(b!.width).toBeGreaterThanOrEqual(44);
      expect(b!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("with every feature off, the header holds no links to pages that do not exist", async ({ page }) => {
    await page.goto("/");
    const links = page.locator("body > header a, body > footer a");
    const hrefs = await links.evaluateAll((els) =>
      els.map((e) => (e as HTMLAnchorElement).getAttribute("href")),
    );
    // Only the wordmark links, both to the home page.
    expect(hrefs.every((h) => h === "/")).toBe(true);
    expect(await page.locator("body > nav").count()).toBe(0); // no tab bar yet
  });

  test("every visible header and footer link returns 200", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page
      .locator("body > header a, body > footer a")
      .evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLAnchorElement).pathname))]);
    for (const path of hrefs) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
    }
  });
});
