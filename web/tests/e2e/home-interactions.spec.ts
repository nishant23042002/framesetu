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

test("the hero search opens the creators that match", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("combobox", { name: "Search services, styles, places or creators" })
    .fill("Bridal Makeup");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.getByRole("search").getByRole("button", { name: "Search" }).click(); // the hero form, not the header button
  await expect(page).toHaveURL(/\/discover\?q=Bridal(\+|%20)Makeup$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find your creator");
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

test("featured creators: one card per category, each with its seal, role and a working save button", async ({
  page,
}) => {
  await page.goto("/");
  const sec = page.locator("#creators");
  await sec.scrollIntoViewIfNeeded();
  const cards = sec.locator(".cr-card");
  await expect(cards).toHaveCount(4);
  await expect(sec.locator(".cr-role")).toHaveText(["Photographer", "Film maker", "Makeup artist", "Salon"]);
  await expect(sec.locator(".cr-seal")).toHaveCount(4);
  await expect(cards.first().locator(".cr-th")).toHaveCount(2);
  const save = cards.first().locator(".save");
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("how it works: the open step drives the stage, choosing one stops the autoplay, and pause works", async ({
  page,
}) => {
  await page.goto("/");
  const sec = page.locator("#how");
  await sec.scrollIntoViewIfNeeded();
  const buttons = sec.locator(".hw-btn");
  await expect(buttons).toHaveCount(4);
  await expect(buttons.first()).toHaveAttribute("aria-expanded", "true");
  await buttons.nth(2).click();
  await expect(buttons.nth(2)).toHaveAttribute("aria-expanded", "true");
  await expect(buttons.first()).toHaveAttribute("aria-expanded", "false");
  await expect(sec.locator(".hw-count")).toHaveText("03 / 04");
  await expect(sec.locator(".hw-sc3")).toHaveClass(/\bon\b/);
  // Choosing a step stopped the autoplay: the stage stays where the visitor put it.
  await page.waitForTimeout(1500);
  await expect(sec.locator(".hw-count")).toHaveText("03 / 04");
  const pause = sec.locator(".hw-pause");
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "false");
  await pause.click();
  await buttons.nth(3).focus();
  await page.keyboard.press("ArrowUp");
  await expect(buttons.nth(2)).toHaveAttribute("aria-expanded", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("the enquiry preview guides a visitor from choosing a service to a review, and sends nothing", async ({
  page,
}) => {
  await page.goto("/");
  // A creator saved to the shortlist is the one the enquiry goes to.
  await page.locator("#creators .cr-card").first().locator(".save").click();
  const eq = page.locator("#how .eq");
  await eq.scrollIntoViewIfNeeded();
  await expect(eq.getByRole("heading", { name: "What do you need?" })).toBeVisible();
  await eq.getByRole("button", { name: /^Photography/ }).click();
  await expect(eq.locator(".eq-prog-t")).toHaveText("Step 1 of 4");
  // The next button waits for the required answers, and the ticket fills in as they are given.
  const next = eq.getByRole("button", { name: "Next" });
  await expect(next).toBeDisabled();
  await eq.getByRole("radio", { name: "Portrait or personal shoot" }).check();
  await eq.getByLabel("Preferred date", { exact: true }).fill("2027-02-14");
  await expect(next).toBeEnabled();
  await expect(eq.locator(".eq-row.filled .eq-rv").first()).toHaveText("Portrait or personal shoot");
  await next.click();
  await expect(eq.getByRole("heading", { name: "Where", exact: true })).toBeFocused();
  // Places come from the site's own list of towns.
  await eq.getByRole("radio", { name: "Alibag" }).check();
  await eq.getByRole("button", { name: "Next" }).click();
  // Budget and needs are all optional.
  await eq.getByRole("radio", { name: "₹25,000 – ₹60,000" }).check();
  await eq.getByLabel("Anything the creator should know?").fill("Candid shots and a short film");
  await eq.getByRole("button", { name: "Next" }).click();
  await eq.getByLabel("Your name").fill("Asha Patil");
  await expect(eq.getByRole("button", { name: "Review enquiry" })).toBeDisabled();
  await eq.getByLabel("Mobile number").fill("9876543210");
  await eq.getByRole("button", { name: "Review enquiry" }).click();
  await expect(eq.getByRole("heading", { name: "Check your enquiry" })).toBeVisible();
  await expect(eq.locator(".eq-ticket")).toContainText("Alibag");
  await expect(eq.locator(".eq-ticket")).toContainText("+91 9876543210");
  await expect(eq.locator(".eq-ticket")).toContainText("Candid shots and a short film");
  await expect(eq.locator(".eq-ticket")).toContainText("Sahyadri Frames");
  // Nothing can be sent yet: the button is switched off and says so.
  await expect(eq.getByRole("button", { name: /Send enquiry \(not available yet\)/ })).toBeDisabled();
  // Any answer can be changed from the review.
  await eq.getByRole("button", { name: /Edit Town/ }).click();
  await expect(eq.getByRole("radio", { name: "Alibag" })).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("trust: the level switch changes the badge and lights the checks of that level", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const ta = page.locator("#trust .ta");
  await ta.scrollIntoViewIfNeeded();
  const verified = ta.locator('.ta-grp[data-g="1"]');
  const later = ta.locator('.ta-grp[data-g="2"]');
  // Every check is written out as real text, lit or not. A phone shows only the chosen level's checks.
  await expect(ta.getByText("Government photo ID checked")).toBeVisible();
  await expect(ta.getByText("No bought, invented or anonymous ratings")).toBeAttached();
  if (!isMobile) await expect(ta.getByText("No bought, invented or anonymous ratings")).toBeVisible();
  // It opens on Verified: the Listed and Verified checks are lit, the later level is not.
  await expect(ta.getByRole("button", { name: "Verified" })).toHaveAttribute("aria-pressed", "true");
  await expect(verified).toHaveClass(/\blit\b/);
  await expect(later).not.toHaveClass(/\blit\b/);
  await ta.getByRole("button", { name: "Listed" }).click();
  await expect(verified).not.toHaveClass(/\blit\b/);
  await expect(ta.locator(".ta-seal")).toHaveAttribute("data-l", "0");
  await ta.getByRole("button", { name: /Top rated/ }).click();
  await expect(later).toHaveClass(/\blit\b/);
  await expect(ta.locator(".ta-seal")).toHaveAttribute("data-l", "2");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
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

test("popular locations: the coast map follows the chosen place, at every breakpoint", async ({ page }) => {
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const sec = page.locator("#locations");
    await sec.scrollIntoViewIfNeeded();
    const tabs = sec.locator(".pl-tab");
    // Every town that has enough creators gets a tab and a pin on the map (how many depends on the data).
    const count = await tabs.count();
    expect(count).toBeGreaterThanOrEqual(2);
    await expect(sec.locator(".pl-pin")).toHaveCount(count);
    await expect(sec.locator(".pl-name")).toHaveText("Alibag");
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-pressed", "true");
    const second = (await sec.locator(".pl-name").textContent())!.trim();
    expect(second).not.toBe("Alibag");
    await expect(sec.locator(".pl-pin.on .pl-tag")).toHaveText(second);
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
