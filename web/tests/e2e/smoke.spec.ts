import { expect, test } from "@playwright/test";

test.describe("foundations smoke", () => {
  test("home page loads with the brand words and no errors", async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(`console: ${m.text()}`);
    });

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/FRAMESETU/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find the artist behind the look.");
    await expect(page.locator(".hero-crafts li")).toHaveText(["Photography", "Films", "Beauty", "Creative"]);
    await expect(page.getByRole("link", { name: "FRAMESETU home" }).first()).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("a local build asks search engines to stay away", async ({ page, request }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const robots = await request.get("/robots.txt");
    expect(await robots.text()).toMatch(/Disallow: \//);
  });

  test("the English prefix redirects to the unprefixed address", async ({ request }) => {
    const res = await request.get("/en", { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(new URL(res.headers()["location"]!, "http://localhost").pathname).toBe("/");

    const deep = await request.get("/en/dev/styleguide", { maxRedirects: 0 });
    expect(deep.status()).toBe(308);
    expect(new URL(deep.headers()["location"]!, "http://localhost").pathname).toBe("/dev/styleguide");
  });

  test("an address with no page gets a real 404 page", async ({ page }) => {
    for (const path of ["/does-not-exist", "/mr", "/mr/about", "/xx/yy/zz"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page could not be found.");
      await expect(page.getByRole("link", { name: "Back to the home page" })).toBeVisible();
    }
  });

  test("brand files and icons are served", async ({ request }) => {
    for (const path of [
      "/icon.svg",
      "/favicon.ico",
      "/apple-icon.png",
      "/opengraph-image.png",
      "/twitter-image.png",
      "/brand/framesetu-wordmark.svg",
      "/brand/icons/icon-192.png",
      "/brand/icons/icon-512.png",
      "/brand/icons/icon-maskable-512.png",
    ]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
    }
    const manifest = await (await request.get("/manifest.webmanifest")).json();
    expect(manifest.name).toBe("FRAMESETU");
    expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(["192x192", "512x512", "512x512"]);
    expect(manifest.icons.at(-1).purpose).toBe("maskable");
  });

  test("share image links are in the page head", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /opengraph-image/);
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "FRAMESETU");
    await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute("href", /icon/);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#F5F6F8");
  });

  test("the skip link is the first tab stop and jumps to the main content", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard test");
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("soft navigation works through the language rewrite", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Open the style guide" }).click();
    await expect(page).toHaveURL(/\/dev\/styleguide$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Style guide");
    // back to the home page through the wordmark link, still without an /en prefix
    await page.getByRole("link", { name: "FRAMESETU home" }).first().click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find the artist behind the look.");
  });
});
