import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

for (const path of ["/", "/dev/styleguide", "/does-not-exist", "/sign-in", "/dev/outbox"]) {
  for (const theme of ["light", "dark"] as const) {
    test(`axe finds no violations on ${path} in ${theme} mode`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("fs-theme", t), theme);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const summary = results.violations.map(
        (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
      );
      expect(summary).toEqual([]);
    });
  }
}

test("the open phone menu passes axe too", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone only");
  await page.goto("/dev/styleguide");
  await page.getByTestId("styleguide-header").getByRole("button", { name: "Menu" }).click();
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});
