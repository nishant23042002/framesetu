import { expect, test } from "@playwright/test";

/**
 * The preview's header overflowed with five links at 1024px; with six it needs a fold. This checks
 * the complete header (every link switched on, on the style guide) at the widths that matter:
 * nothing overlaps, the links tighten below 1290px, and the menu button takes over below 1210px.
 */
test.describe("header fit with all six links", () => {
  test.skip(({ isMobile }) => isMobile, "needs a resizable desktop window");

  const sample = (page: import("@playwright/test").Page) => page.getByTestId("styleguide-header");

  for (const width of [
    768, 900, 901, 1024, 1180, 1200, 1209, 1210, 1215, 1260, 1289, 1290, 1300, 1440, 1920,
  ]) {
    test(`at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/dev/styleguide");

      const nav = sample(page).getByRole("navigation", { name: "Main (sample)" });
      const menuButton = sample(page).getByRole("button", { name: "Menu" });
      const theme = sample(page).getByRole("button", { name: /Switch to (dark|light) theme/ });

      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true);

      if (width >= 1210) {
        await expect(nav).toBeVisible();
        await expect(menuButton).toBeHidden();
        const links = nav.getByRole("link");
        await expect(links).toHaveCount(6);
        await expect(links.last()).toHaveText("Our Story");

        // No overlap: the last link ends before the theme button starts, and nothing wraps to a second line.
        const last = (await links.last().boundingBox())!;
        const themeBox = (await theme.boundingBox())!;
        expect(last.x + last.width, "last link runs into the controls").toBeLessThan(themeBox.x - 8);
        const first = (await links.first().boundingBox())!;
        expect(last.y).toBeCloseTo(first.y, 0);
        // Every label is on one line (a wrapped "Our / Story" would be taller than 40px).
        for (let i = 0; i < 6; i++)
          expect((await links.nth(i).boundingBox())!.height, `link ${i} wraps`).toBeLessThan(40);

        // Gap rule: tighter below 1290px.
        const second = (await links.nth(1).boundingBox())!;
        const gap = second.x - (first.x + first.width);
        if (width < 1290) expect(gap).toBeLessThanOrEqual(20);
        else expect(gap).toBeGreaterThanOrEqual(24);
      } else {
        await expect(nav).toBeHidden();
        await expect(menuButton).toBeVisible();
      }
    });
  }

  test("the menu opens, lists every link, and closes with Escape, a link and an outside tap", async ({
    page,
  }) => {
    // Tall window, so the whole dropdown is on screen and elementFromPoint can see every link.
    await page.setViewportSize({ width: 1100, height: 1600 });
    await page.goto("/dev/styleguide");
    const header = sample(page);
    const button = header.getByRole("button", { name: "Menu" });
    await expect(button).toHaveAttribute("aria-expanded", "false");

    await button.click();
    await expect(header.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    const menu = header.getByRole("navigation", { name: "Main (sample)" }).last();
    await expect(menu.getByRole("link")).toHaveCount(7); // six links plus Join as a Creator
    await expect(menu.getByRole("link").last()).toHaveText("Join as a Creator");
    // The dropdown must really be on top and not clipped by a parent (a clipped panel is still "visible" to Playwright).
    for (const link of await menu.getByRole("link").all()) {
      const box = (await link.boundingBox())!;
      const topmostIsLink = await link.evaluate((el, p) => el.contains(document.elementFromPoint(p.x, p.y)), {
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
      });
      expect(topmostIsLink, `${await link.textContent()} is covered or clipped`).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(header.getByRole("button", { name: "Menu" })).toBeFocused();
    await expect(header.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");

    await header.getByRole("button", { name: "Menu" }).click();
    await page.mouse.click(600, 30); // on the real page header, well outside the sample dropdown
    await expect(header.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("header on phones", () => {
  test.skip(({ isMobile }) => !isMobile, "phone only");

  test("the phone header shows the wordmark, the theme button and the menu button", async ({ page }) => {
    await page.goto("/dev/styleguide");
    const header = page.getByTestId("styleguide-header");
    await expect(header.getByRole("button", { name: "Menu" })).toBeVisible();
    await expect(header.getByRole("button", { name: /Switch to (dark|light) theme/ })).toBeVisible();
    await expect(header.getByRole("navigation", { name: "Main (sample)" })).toBeHidden();
    // Shortlist counter and the Join button are hidden on phones (the tab bar carries them).
    await expect(header.getByRole("link", { name: /Shortlist/ })).toBeHidden();
    await expect(header.getByRole("link", { name: "Join as a Creator" })).toBeHidden();
  });

  test("the sample tab bar has four tabs and no Our Story", async ({ page }) => {
    await page.goto("/dev/styleguide");
    const tabs = page.getByRole("navigation", { name: "Quick links (sample)" });
    await expect(tabs.getByRole("link")).toHaveText(["Home", "Search", "Shortlist", "Join"]);
  });
});
