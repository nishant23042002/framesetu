import { expect, test } from "@playwright/test";
import { TEXT_ZONES } from "../../src/lib/about/scrim";

test("Our Story keeps the client's headings and founder slots", async ({ page }) => {
  await page.goto("/about");
  await expect(page).toHaveTitle("Our Story – Bringing Stories Together | FRAMESETU");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/about$/);
  await expect(page.locator("main h1")).toHaveText("Bringing Stories Together.");
  await expect(page.locator("main h2")).toHaveText([
    "It Started With An Idea.",
    "More Than Just A Platform.",
    "The People Behind FRAMESETU.",
    "What We Believe",
  ]);
  await expect(page.getByTestId("founder-card")).toHaveCount(3);
  await expect(page.getByText("Placeholder photo", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Read story" })).toHaveCount(0);
});

test("the opening band follows the screen and keeps its text inside", async ({ page }) => {
  await page.goto("/about");
  const geometry = await page.evaluate(() => {
    const band = document.querySelector(".about-band")!.getBoundingClientRect();
    const text = [...document.querySelectorAll("[data-band]")].map((el) => {
      const box = el.getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
    });
    return {
      band: { left: band.left, right: band.right, top: band.top, bottom: band.bottom, height: band.height },
      text,
    };
  });
  expect(geometry.band.height).toBeGreaterThanOrEqual(520);
  expect(geometry.band.height).toBeLessThanOrEqual(761);
  for (const box of geometry.text) {
    expect(box.left).toBeGreaterThanOrEqual(geometry.band.left);
    expect(box.right).toBeLessThanOrEqual(geometry.band.right);
    expect(box.top).toBeGreaterThanOrEqual(geometry.band.top);
    expect(box.bottom).toBeLessThanOrEqual(geometry.band.bottom);
  }
});

test("home variant addresses redirect to the canonical home page", async ({ request }) => {
  for (const path of ["/h/3", "/en/h/3"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(new URL(res.headers().location!, "http://localhost").pathname).toBe("/");
  }
});

for (const path of ["/", "/about"]) {
  test(`${path} has one h1 and no skipped heading levels`, async ({ page }) => {
    await page.goto(path);
    const levels = await page
      .locator("h1, h2, h3, h4, h5, h6")
      .evaluateAll((els) => els.map((e) => Number(e.tagName.slice(1))));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i]! - levels[i - 1]!).toBeLessThanOrEqual(1);
  });
}

test("opening-band text stays inside the zones the scrim was tested for", async ({ page }) => {
  for (const width of [375, 430, 900, 901, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/about");
    const zones = width >= 901 ? TEXT_ZONES.wide : TEXT_ZONES.narrow;
    // y is measured up from the bottom of the band, as in TEXT_ZONES
    const found = await page.evaluate(() => {
      const band = document.querySelector(".about-band")!.getBoundingClientRect();
      return [...document.querySelectorAll("[data-band]")].map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const r = range.getBoundingClientRect(); // the text itself, not its block
        return {
          kind: el.getAttribute("data-band") as "light" | "mist",
          x0: (r.left - band.left) / band.width,
          x1: (r.right - band.left) / band.width,
          y0: 1 - (r.bottom - band.top) / band.height,
          y1: 1 - (r.top - band.top) / band.height,
        };
      });
    });
    expect(found.length).toBeGreaterThan(0);
    for (const t of found) {
      const zone = zones[t.kind];
      const label = `${width}px ${t.kind}`;
      expect(t.x0, label).toBeGreaterThanOrEqual(zone.x[0] - 0.005);
      expect(t.x1, label).toBeLessThanOrEqual(zone.x[1] + 0.005);
      expect(t.y0, label).toBeGreaterThanOrEqual(zone.y[0] - 0.005);
      expect(t.y1, label).toBeLessThanOrEqual(zone.y[1] + 0.005);
    }
  }
});
