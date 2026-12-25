import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const PAGES = [
  "/",
  "/about",
  "/dev/styleguide",
  "/does-not-exist",
  "/join",
  "/dev/outbox",
  "/discover",
  "/c/photography",
  "/locations/alibag",
  "/creators/alibag/sahyadri-frames",
  "/trust",
  "/faq",
  "/contact",
  "/report",
  "/terms",
];
for (const path of PAGES) {
  for (const theme of ["light", "dark"] as const) {
    test(`axe finds no violations on ${path} in ${theme} mode`, async ({ page, isMobile }) => {
      if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
      await page.addInitScript((t) => localStorage.setItem("fs-theme", t), theme);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      // Inspect settled page content, not a frame in the one-time reveal motions.
      await page.waitForTimeout(1600); // the header settles in over about 1.2 s
      const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const summary = results.violations.map(
        (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
      );
      expect(summary).toEqual([]);
    });
  }
}

for (const theme of ["light", "dark"] as const) {
  test(`axe finds no violations in the "all at once" style layout in ${theme} mode`, async ({
    page,
    isMobile,
  }) => {
    if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript((t) => {
      localStorage.setItem("fs-theme", t);
      localStorage.setItem("framesetu.styles.layout", "all");
    }, theme);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.locator(".fx-grid").scrollIntoViewIfNeeded();
    await page.waitForTimeout(2200); // the tiles settle in, one after another
    const results = await new AxeBuilder({ page }).include("#styles").withTags(TAGS).analyze();
    const summary = results.violations.map(
      (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
    );
    expect(summary).toEqual([]);
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`axe finds no violations in the enquiry preview, mid-flow, in ${theme} mode`, async ({
    page,
    isMobile,
  }) => {
    if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript((t) => localStorage.setItem("fs-theme", t), theme);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const eq = page.locator("#how .eq");
    await eq.scrollIntoViewIfNeeded();
    await eq.getByRole("button", { name: /^Makeup/ }).click();
    await page.waitForTimeout(800);
    const results = await new AxeBuilder({ page }).include("#how .eq").withTags(TAGS).analyze();
    const summary = results.violations.map(
      (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
    );
    expect(summary).toEqual([]);
  });
}

test("the open phone menu passes axe too", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.locator("body > header").getByRole("button", { name: "Menu" }).click();
  await page.waitForTimeout(1900); // the circle grows and the links rise in one after another; measure them settled
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
  ).toEqual([]);
});
