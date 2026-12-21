import { expect, test } from "@playwright/test";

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
