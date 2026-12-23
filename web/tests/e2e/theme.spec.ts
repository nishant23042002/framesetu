import { expect, test, type Page } from "@playwright/test";

const LIGHT_BG = "rgb(245, 246, 248)";
const DARK_BG = "rgb(10, 18, 38)";

const bodyBackground = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

// The theme button lives in the floating tools, folded away at the right edge until its tab is clicked.
async function openTools(page: Page) {
  await page.waitForLoadState("networkidle");
  const tab = page.getByRole("button", { name: "Quick tools" });
  if ((await tab.getAttribute("aria-expanded")) !== "true") await tab.click();
  await expect(toggle(page)).toBeVisible();
}
const toggle = (page: Page) => page.getByRole("button", { name: /Switch to (dark|light) theme/ }).first();

test.describe("themes", () => {
  test("starts in Light Editorial and switches to Dark Studio and back", async ({ page }) => {
    await page.goto("/");
    await openTools(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(await bodyBackground(page)).toBe(LIGHT_BG);
    await expect(toggle(page)).toHaveAccessibleName("Switch to dark theme");

    await toggle(page).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await bodyBackground(page)).toBe(DARK_BG);
    await expect(toggle(page)).toHaveAccessibleName("Switch to light theme");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0A1226");

    await toggle(page).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(await bodyBackground(page)).toBe(LIGHT_BG);
  });

  test("remembers the choice and applies it before the first paint (no flash)", async ({ page }) => {
    await page.goto("/");
    await openTools(page);
    await toggle(page).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Record the moment data-theme becomes dark. If the <body> does not exist yet at that moment, the
    // change happened while the browser was still reading <head>, so before anything could be painted.
    await page.addInitScript(() => {
      const w = window as unknown as { __dark: { bodyExisted: boolean | null; readyState: string | null } };
      w.__dark = { bodyExisted: null, readyState: null };
      // Observe the whole document: at this moment <html> may not exist yet.
      new MutationObserver(() => {
        if (
          document.documentElement?.getAttribute("data-theme") === "dark" &&
          w.__dark.bodyExisted === null
        ) {
          w.__dark = { bodyExisted: document.body !== null, readyState: document.readyState };
        }
      }).observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    });

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const dark = await page.evaluate(
      () =>
        (window as unknown as { __dark: { bodyExisted: boolean | null; readyState: string | null } }).__dark,
    );
    expect(dark.bodyExisted, "data-theme never changed to dark").not.toBeNull();
    expect(dark.bodyExisted, "dark was applied after the body started rendering (a possible flash)").toBe(
      false,
    );
    expect(dark.readyState).toBe("loading");
    expect(await bodyBackground(page)).toBe(DARK_BG);
  });

  test("a saved choice also applies on another page", async ({ page }) => {
    await page.goto("/");
    await openTools(page);
    await toggle(page).click();
    await page.goto("/dev/styleguide");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("ignores a stored value it does not know", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("fs-theme", "purple"));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });
});
