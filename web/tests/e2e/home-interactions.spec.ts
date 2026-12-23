import { expect, test } from "@playwright/test";

test("deck buttons and keyboard change styles without repeat", async ({ page }) => {
  await page.goto("/");
  const status = page.getByRole("status").filter({ hasText: /style \d+ of 14/ });
  const first = await status.textContent();
  await page.getByRole("button", { name: "Next style" }).click();
  await expect(status).not.toHaveText(first || "");
  const second = await status.textContent();
  await page.getByRole("button", { name: "Previous style" }).click();
  await expect(status).toHaveText(first || "");
  await page.getByRole("region", { name: /Style gallery/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(status).not.toHaveText(first || "");
  await expect(status).toHaveText(second || "");
});

test("search preview explains that results arrive later", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("combobox", { name: "Search services, styles, places or creators" })
    .fill("Bridal Makeup");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.getByRole("search").getByRole("button", { name: "Search" }).click(); // the hero form, not the header button
  await expect(
    page.getByText("Search results are built in the next update.", { exact: false }),
  ).toBeVisible();
});

test("shortlist holds at most three creators in this browser", async ({ page }) => {
  await page.goto("/");
  const feed = page.locator("#feed");
  const buttons = feed.getByRole("button", { name: /^Save .* to shortlist$/ });
  for (let i = 0; i < 3; i++) await buttons.first().click();
  await expect(page.getByRole("region", { name: "Your shortlist" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Your shortlist" }).getByRole("button", { name: /^Remove / }),
  ).toHaveCount(3);
  await buttons.first().click();
  await expect(page.getByText("You can shortlist up to 3 creators.")).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Your shortlist" }).getByRole("button", { name: /^Remove / }),
  ).toHaveCount(3);
  await page.getByRole("button", { name: "Clear shortlist" }).click();
  await expect(page.getByRole("region", { name: "Your shortlist" })).toHaveCount(0);
});

test("two visible locations keep portrait-sized cards at every breakpoint", async ({ page }) => {
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const cards = page.locator("#locations .ltile");
    await expect(cards).toHaveCount(2);
    const box = await cards.first().boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeLessThanOrEqual(width <= 560 ? 200 : 250);
    expect(box!.height / box!.width).toBeGreaterThan(1.3);
    expect(box!.height / box!.width).toBeLessThan(1.4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("dragging the deck either way brings up a different style", async ({ page }) => {
  await page.goto("/");
  const status = page.getByRole("status").filter({ hasText: /style \d+ of 14/ });
  const deck = page.getByRole("region", { name: /Style gallery/ });
  await expect(status).toBeVisible();
  const box = (await deck.boundingBox())!;
  const y = box.y + Math.min(box.height / 2, 300);
  for (const [from, to] of [
    [box.x + box.width * 0.7, box.x + box.width * 0.15],
    [box.x + box.width * 0.3, box.x + box.width * 0.85],
  ]) {
    await page.evaluate(() => window.scrollTo(0, 0));
    const before = await status.textContent();
    await page.mouse.move(from!, y);
    await page.mouse.down();
    await page.mouse.move((from! + to!) / 2, y, { steps: 4 });
    await page.mouse.move(to!, y, { steps: 4 });
    await page.mouse.up();
    await expect(status).not.toHaveText(before || "");
    // The flung card leaves the screen; it must never leave the page wider than the window.
    await page.waitForTimeout(500);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBeLessThanOrEqual(0);
  }
});

test("the first card is random from request to request", async ({ request }) => {
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const html = await (await request.get("/")).text();
    const first = html.match(/role="status" aria-live="polite">([^<]*style \d+ of 14)</);
    expect(first, "deck status line in the page").not.toBeNull();
    seen.add(first![1]!);
  }
  expect(seen.size).toBeGreaterThanOrEqual(6);
});
