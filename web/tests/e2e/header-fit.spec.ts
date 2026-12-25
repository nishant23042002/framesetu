import { expect, test, type Page } from "@playwright/test";

/**
 * The header is a flat bar with the logo in the middle. This checks the complete header (every link and
 * the Join button switched on, on the style guide) at the widths that matter, and at both sides of each
 * breakpoint: the logo is centred, nothing overlaps or leaves the bar, every label stays on one line, every
 * control is at least 44px, the links sit in the bar from 1100px, and the full-screen menu takes over below.
 */
const SAMPLE = '[data-testid="styleguide-header"]';

/** Measures the sample header in the page, so the checks below read plainly. */
function measure(page: Page) {
  return page.evaluate((root) => {
    const rect = (e: Element) => e.getBoundingClientRect();
    const visible = (e: Element) => {
      const style = getComputedStyle(e);
      return style.display !== "none" && style.visibility !== "hidden" && rect(e).width > 0;
    };
    const bar = document.querySelector(`${root} .hdr-bar`) as HTMLElement;
    const inner = bar.querySelector(".hdr-in") as HTMLElement;
    const doc = document.documentElement;
    const logo = rect(bar.querySelector(".hdr-logo")!);
    // The visible controls of the left and right zones, left to right, then the logo between them.
    const left = [...bar.querySelectorAll(".hdr-left > *")].filter(visible);
    const right = [...bar.querySelectorAll(".hdr-right > *")].filter(visible);
    const name = (e: Element) => String(e.className || e.tagName).split(" ")[0];
    const items = [
      ...left.map((e) => ({ name: name(e), left: rect(e).left, right: rect(e).right })),
      { name: "logo", left: logo.left, right: logo.right },
      ...right.map((e) => ({ name: name(e), left: rect(e).left, right: rect(e).right })),
    ];
    const overlaps = items.flatMap((item, i) =>
      i > 0 && item.left < items[i - 1]!.right - 0.5 ? [`${items[i - 1]!.name} / ${item.name}`] : [],
    );
    const links = [...bar.querySelectorAll(".hdr-link")].filter(visible);
    const targets = [...bar.querySelectorAll("button, a.hdr-cta, a.hdr-chip, a.hdr-link")]
      .filter(visible)
      .map((e) => ({ name: name(e), w: rect(e).width, h: rect(e).height }));
    const inBox = rect(inner);
    return {
      overflow: doc.scrollWidth > doc.clientWidth,
      logoOffCentre: Math.abs((logo.left + logo.right) / 2 - doc.clientWidth / 2),
      headerHeight: rect(bar.closest("header")!).height,
      logoWidth: logo.width,
      overlaps,
      leftEdge: items[0]!.left - inBox.left,
      rightEdge: inBox.right - items[items.length - 1]!.right,
      smallTargets: targets.filter((t) => t.w < 43.5 || t.h < 43.5).map((t) => `${t.name} ${t.w}x${t.h}`),
      linkHeights: links.map((l) => rect(l).height),
      linkLefts: links.map((l) => rect(l).left),
      linkRights: links.map((l) => rect(l).right),
      leftZoneRight: left.length ? rect(left[left.length - 1]!).right : 0,
      rightZoneLeft: right.length ? rect(right[0]!).left : 0,
      cta: !!bar.querySelector(".hdr-cta") && visible(bar.querySelector(".hdr-cta")!),
      chip: !!bar.querySelector(".hdr-chip") && visible(bar.querySelector(".hdr-chip")!),
    };
  }, SAMPLE);
}

test.describe("header fit with all six links and the Join button", () => {
  test.skip(({ isMobile }) => isMobile, "needs a resizable desktop window");

  const sample = (page: Page) => page.getByTestId("styleguide-header");

  for (const width of [
    320, 359, 360, 375, 560, 561, 700, 768, 900, 901, 1024, 1099, 1100, 1180, 1250, 1366, 1439, 1440, 1920,
    2560,
  ]) {
    test(`at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/dev/styleguide");

      const nav = sample(page).getByRole("navigation", { name: "Main (sample)" });
      const menuButton = sample(page).getByRole("button", { name: "Menu" });
      const m = await measure(page);

      // The page never scrolls sideways, and the logo is exactly in the middle.
      expect(m.overflow, "page scrolls sideways").toBe(false);
      expect(m.logoOffCentre, "logo is off centre").toBeLessThanOrEqual(1.5);
      // Same footprint as the old bar, so nothing below it moves.
      expect(m.headerHeight).toBeCloseTo(width < 561 ? 60 : 76, 0);
      // Nothing overlaps, and the controls keep clear of the screen edge.
      expect(m.overlaps, "controls overlap").toEqual([]);
      expect(m.leftEdge, "left control is outside the bar").toBeGreaterThanOrEqual(0);
      expect(m.rightEdge, "right control is outside the bar").toBeGreaterThanOrEqual(0);
      expect(m.smallTargets, "controls under 44px").toEqual([]);

      if (width >= 1100) {
        await expect(nav).toBeVisible();
        await expect(menuButton).toBeHidden();
        // Discover (the four sections in a panel), Trust and Our Story.
        const links = nav.getByRole("link");
        await expect(links).toHaveCount(2);
        await expect(links.last()).toHaveAccessibleName("Our Story");
        await expect(nav.getByRole("button", { name: "Discover" })).toBeVisible();
        // Every label is on one line, the links do not overlap each other, and there is air before the logo.
        for (const [i, h] of m.linkHeights.entries()) expect(h, `link ${i} wraps`).toBeLessThanOrEqual(45);
        for (let i = 1; i < m.linkLefts.length; i++)
          expect(m.linkLefts[i]!, `link ${i} overlaps the one before`).toBeGreaterThanOrEqual(
            m.linkRights[i - 1]! - 0.5,
          );
        expect(m.cta, "Join as a Creator is missing").toBe(true);
        // The shortlist and the theme button no longer sit in the header: they float, folded at the edge.
        expect(m.chip, "the shortlist left the header").toBe(false);
      } else {
        await expect(nav).toBeHidden();
        await expect(menuButton).toBeVisible();
        expect(m.cta).toBe(false);
        expect(m.chip, "the shortlist left the header").toBe(false);
      }
    });
  }

  test("the Discover panel opens on a click, lists the four sections, and closes with Escape", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/dev/styleguide");
    const nav = sample(page).getByRole("navigation", { name: "Main (sample)" });
    const trigger = nav.getByRole("button", { name: "Discover" });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const tiles = sample(page).locator(".hdr-tile");
    await expect(tiles).toHaveCount(4);
    await expect(tiles.first()).toBeVisible();
    await page.waitForTimeout(600);
    // The panel hangs from the bar, inside the window, with nothing sideways.
    const panel = (await sample(page).locator(".hdr-mega").boundingBox())!;
    expect(panel.x).toBeGreaterThanOrEqual(0);
    expect(panel.x + panel.width).toBeLessThanOrEqual(1280 + 0.5);
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
    await expect(tiles.first()).toBeHidden();
  });

  test("the menu opens, lists every link, and closes with Escape and with a link", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 });
    await page.goto("/");
    const header = page.locator("body > header");
    const button = header.getByRole("button", { name: "Menu" });
    await expect(button).toHaveAttribute("aria-expanded", "false");

    await button.click();
    await expect(header.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
    const menu = header.getByRole("navigation", { name: "Main" }).last();
    await expect(menu.getByRole("link", { name: "Our Story" })).toBeVisible();
    // Wait for the links to finish rising in, then check each really is on top and not clipped by a parent.
    await page.waitForTimeout(1400);
    for (const link of await menu.getByRole("link").all()) {
      const box = (await link.boundingBox())!;
      const topmostIsLink = await link.evaluate((el, p) => el.contains(document.elementFromPoint(p.x, p.y)), {
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
      });
      expect(topmostIsLink, `${await link.textContent()} is covered or clipped`).toBe(true);
    }
    // The page behind cannot be reached while the menu is open.
    await expect(page.locator("body > main")).toHaveAttribute("inert", "");

    await page.keyboard.press("Escape");
    await expect(header.getByRole("button", { name: "Menu" })).toBeFocused();
    await expect(header.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("body > main")).not.toHaveAttribute("inert", "");

    await header.getByRole("button", { name: "Menu" }).click();
    await page.waitForTimeout(1000);
    await menu.getByRole("link", { name: "Our Story" }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(header.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });

  test("the menu closes by itself when the window grows past the breakpoint", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 900 });
    await page.goto("/");
    const header = page.locator("body > header");
    await header.getByRole("button", { name: "Menu" }).click();
    await expect(header.getByRole("button", { name: "Close menu" })).toBeVisible();
    await page.setViewportSize({ width: 1300, height: 900 });
    await expect(page.locator("body > main")).not.toHaveAttribute("inert", "");
    await expect(header.getByRole("navigation", { name: "Main" }).first()).toBeVisible();
  });
});

test.describe("header on phones", () => {
  test.skip(({ isMobile }) => !isMobile, "phone only");

  test("the phone header shows the menu button, the logo and search, and the theme button floats", async ({ page }) => {
    await page.goto("/dev/styleguide");
    const header = page.getByTestId("styleguide-header");
    await expect(header.getByRole("button", { name: "Menu" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Search" })).toBeVisible();
    // The theme button left the header: it floats at the bottom right.
    await expect(header.getByRole("button", { name: /Switch to (dark|light) theme/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Quick tools" })).toBeVisible();
    await expect(header.getByRole("navigation", { name: "Main (sample)" })).toBeHidden();
    // The shortlist counter and Join button are hidden on phones (the menu and tab bar carry them).
    await expect(header.getByRole("link", { name: /Shortlist/ })).toBeHidden();
    await expect(header.getByRole("link", { name: "Join as a Creator" })).toBeHidden();
  });

  test("the phone menu reaches search, and the palette opens full width", async ({ page }) => {
    await page.goto("/");
    const header = page.locator("body > header");
    await header.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Search styles, services or towns" }).click();
    const input = page.locator("dialog").getByRole("combobox");
    await expect(input).toBeFocused();
    const card = (await page.locator(".hdr-pal-card").boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(card.x).toBeGreaterThanOrEqual(0);
    expect(card.x + card.width).toBeLessThanOrEqual(viewport.width);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog")).toHaveCount(0);
  });

  test("the sample tab bar has five tabs and no Our Story", async ({ page }) => {
    await page.goto("/dev/styleguide");
    const tabs = page.getByRole("navigation", { name: "Quick links (sample)" });
    await expect(tabs.getByRole("link")).toHaveText(["Home", "Styles", "Search", "Shortlist", "Sign in"]);
  });
});

test.describe("header search and links", () => {
  test.skip(({ isMobile }) => isMobile, "desktop only");

  test("Ctrl K opens the palette, filters real names, and Escape closes it", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Control+k");
    const input = page.locator("dialog").getByRole("combobox");
    await expect(input).toBeFocused();
    await expect(page.locator("dialog").getByRole("option", { name: "Our Story" })).toBeVisible();
    await input.fill("zzzz-nothing");
    // With nothing else to offer, what was typed can still be searched.
    await expect(page.locator("dialog").getByRole("option")).toHaveCount(1);
    await expect(page.locator("dialog").getByRole("option", { name: "zzzz-nothing" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog")).toHaveCount(0);
  });

  test("the glass spotlight follows the pointer along the links and the current page is marked", async ({
    page,
  }) => {
    await page.goto("/about");
    await page.waitForLoadState("networkidle");
    const list = page.locator("body > header .hdr-links");
    await expect(page.locator("body > header").getByRole("link", { name: "Our Story" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(list).not.toHaveAttribute("data-hover", "");
    await page.locator("body > header .hdr-link").first().hover();
    await expect(list).toHaveAttribute("data-hover", "");
    const first = await list.evaluate((el) => el.style.getPropertyValue("--sx"));
    await page.locator("body > header .hdr-link").last().hover();
    await expect.poll(() => list.evaluate((el) => el.style.getPropertyValue("--sx"))).not.toBe(first);
    await page.mouse.move(700, 600); // away from the header
    await expect(list).not.toHaveAttribute("data-hover", "");
  });

  test("hovering Discover opens the panel, and moving away closes it", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const trigger = page.locator("body > header").getByRole("button", { name: "Discover" });
    await trigger.hover();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.mouse.move(700, 700);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  test("the four crafts strip is exactly centred and evenly spaced", async ({ page }) => {
    await page.goto("/");
    const m = await page.evaluate(() => {
      const svg = document.querySelector("body > header .hdr-logo svg")!;
      const num = (el: Element, name: string) => Number(el.getAttribute(name));
      const crafts = [...svg.querySelectorAll(".wm-craft")].map((craft) => {
        const box = (craft as SVGGraphicsElement).getBBox();
        // getBBox leaves out strokes. Only the icon's stroke sticks out (3.5 units: 2 on a 24 grid, scaled 3.5, halved),
        // and it is the leftmost thing, so the visible left edge is 3.5 further left.
        const inkLeft = box.x - 3.5;
        const shift = /translate\(0 ([\d.]+)\)/.exec(craft.getAttribute("transform") ?? "");
        return {
          cx: (inkLeft + box.x + box.width) / 2,
          cy: box.y + box.height / 2,
          gapLeft: inkLeft - 247,
          gapRight: 1364 - (box.x + box.width),
          shift: Number(shift?.[1]),
        };
      });
      const win = svg.querySelector("mask rect")!;
      return {
        crafts,
        win: { x: num(win, "x"), y: num(win, "y"), w: num(win, "width"), h: num(win, "height") },
        // The Films icon has a rect of its own; a frame border would be a faint outline.
        decoration: svg.querySelectorAll(".wm-reel rect[stroke-opacity], .wm-perf").length,
      };
    });
    expect(m.crafts).toHaveLength(4);
    // One pitch apart, in order.
    expect(m.crafts.map((c) => c.shift)).toEqual([0, 140, 280, 420]);
    for (const c of m.crafts) {
      // Icon and label together are centred on the letters (x 805.5, capitals y 402.5), with the same room each side.
      expect(Math.abs(c.cx - 805.5), "craft is off centre sideways").toBeLessThanOrEqual(0.75);
      expect(Math.abs(c.cy - 402.5), "craft is off centre up or down").toBeLessThanOrEqual(1.5);
      expect(Math.abs(c.gapLeft - c.gapRight), "left and right room differ").toBeLessThanOrEqual(1.5);
      expect(c.gapLeft, "craft reaches the edge of the letters' footprint").toBeGreaterThan(24);
    }
    // No frame borders and no sprocket holes.
    expect(m.decoration).toBe(0);
    // The window the strip runs in lies between the corners' arms (inner edges 184 and 1416; 306 and 499), clear of them.
    expect(m.win.x).toBeGreaterThan(184 + 3);
    expect(m.win.x + m.win.w).toBeLessThan(1416 - 3);
    expect(m.win.y).toBeGreaterThan(306 + 3);
    expect(m.win.y + m.win.h).toBeLessThan(499 - 3);
  });

  test("the logo types itself in, and hovering it fires the camera click", async ({ page }) => {
    await page.goto("/");
    const letters = page.locator("body > header .hdr-logo .wm-l");
    await expect(letters).toHaveCount(9);
    await expect(page.locator("body > header .hdr-logo .wm-letters")).toHaveCount(1);
    const logo = page.locator("body > header .hdr-logo");
    await logo.hover();
    await expect(logo).toHaveAttribute("data-busy", "");
    // The click lasts 1.3 s and the logo is ready for the next one soon after.
    await expect(logo).not.toHaveAttribute("data-busy", "", { timeout: 3000 });
  });
});
