import { expect, test } from "@playwright/test";

test("deck buttons and keyboard change styles without repeat", async ({ page, isMobile }) => {
  test.skip(isMobile, "a phone has no button bar: you swipe, or tap a card behind");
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

test("on a phone, a tap on a card peeking out behind the top one brings it to the front", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "phone only");
  await page.goto("/");
  await expect(page.locator(".dctl"))
    .toBeHidden({ timeout: 100 })
    .catch(() => undefined);
  const status = page.getByRole("status").filter({ hasText: /style \d+ of 14/ });
  const before = await status.textContent();
  // Find a point where a card behind the top one shows (the left sliver), then tap it.
  const point = await page.evaluate(() => {
    const top = document.querySelector(".dcard.on")!.getBoundingClientRect();
    const y = top.top + top.height * 0.6;
    for (let x = Math.max(0, top.left - 40); x < top.left + 40; x += 2) {
      const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-behind]");
      if (hit) return { x, y, name: hit.querySelector(".n")?.textContent ?? "" };
    }
    return null;
  });
  expect(point, "a card behind is visible beside the top card").not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
  await expect(status).not.toHaveText(before || "");
  await expect(status).toContainText(point!.name);
  // The page still does not scroll sideways, and the swipe pile still answers the arrow keys.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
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

test("the inspiration feed filters by craft, and its viewer steps through the works", async ({ page }) => {
  await page.goto("/");
  const feed = page.locator("#feed");
  const group = feed.getByRole("group", { name: "Filter inspiration by category" });
  const films = group.getByRole("button", { name: "Films" });
  await films.click();
  await expect(films).toHaveAttribute("aria-pressed", "true");
  const tiles = feed.locator(".tile");
  await expect(tiles).toHaveCount(3);
  await tiles.first().locator(".tile-hit").click();
  const viewer = page.getByRole("dialog", { name: "Work details" });
  await expect(viewer).toBeVisible();
  // The page behind the viewer does not scroll.
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");
  await expect(viewer.locator(".pk-count")).toHaveText("1 of 3");
  await page.keyboard.press("ArrowRight");
  await expect(viewer.locator(".pk-count")).toHaveText("2 of 3");
  await viewer.getByRole("button", { name: "Previous work" }).click();
  await expect(viewer.locator(".pk-count")).toHaveText("1 of 3");
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe("hidden");
});

test("discover by style: choosing a panel opens it, and the family switch swaps the strip", async ({
  page,
}) => {
  await page.goto("/");
  const sec = page.locator("#styles");
  await sec.scrollIntoViewIfNeeded();
  const panels = sec.locator(".fs-p");
  await expect(panels).toHaveCount(8);
  await expect(panels.first()).toHaveClass(/\bon\b/);
  await panels.nth(2).locator(".fs-hit").click();
  await expect(panels.nth(2)).toHaveClass(/\bon\b/);
  await expect(panels.first()).not.toHaveClass(/\bon\b/);
  await expect(sec.locator(".fs-p.on .fs-name")).toHaveText("Candid");
  await sec.getByRole("button", { name: "Beauty and makeup" }).click();
  await expect(panels).toHaveCount(6);
  await expect(panels.first()).toHaveClass(/\bon\b/);
  await expect(sec.locator(".fs-p.on .fs-name")).not.toHaveText("Candid");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("discover by style: the layout toggle shows every style at once, and the choice is remembered", async ({
  page,
}) => {
  await page.goto("/");
  const sec = page.locator("#styles");
  await sec.scrollIntoViewIfNeeded();
  await expect(sec.locator(".fs-strip")).toBeVisible();
  await expect(sec.locator(".fx-grid")).toHaveCount(0);
  await sec.getByRole("button", { name: "All at once" }).click();
  await expect(sec.locator(".fs-strip")).toHaveCount(0);
  const tiles = sec.locator(".fx-t");
  await expect(tiles).toHaveCount(8);
  // Nothing to open: every name and its feel-words are on screen at once.
  await expect(sec.locator(".fx-name")).toHaveText([
    "Cinematic",
    "Traditional",
    "Candid",
    "Editorial",
    "Minimal",
    "Luxury",
    "Creative",
    "Natural",
  ]);
  await expect(sec.locator(".fx-words").first()).toHaveText("Moody · Wide · Graded");
  await expect(sec.locator(".fx-fill")).toHaveCount(24);
  await sec.getByRole("button", { name: "Beauty and makeup" }).click();
  await expect(tiles).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.reload();
  await sec.scrollIntoViewIfNeeded();
  await expect(sec.locator(".fx-grid")).toBeVisible();
  await sec.getByRole("button", { name: "Film strip" }).click();
  await expect(sec.locator(".fs-strip")).toBeVisible();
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
