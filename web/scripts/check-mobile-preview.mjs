import { chromium, devices } from "@playwright/test";

const base = process.env.M2A_BASE_URL || "http://192.168.0.101:3000";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage({ ...devices["Pixel 7"], viewport: { width: 375, height: 812 } });
  const errors = [];
  const failures = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => failures.push(`${request.url()}: ${request.failure()?.errorText}`));
  page.on("response", (response) => {
    if (response.status() >= 400) failures.push(`${response.url()}: ${response.status()}`);
  });
  const response = await page.goto(base, { waitUntil: "networkidle" });
  const before = {
    theme: await page.locator("html").getAttribute("data-theme"),
    style: await page
      .getByRole("status")
      .filter({ hasText: /style \d+ of 14/ })
      .textContent(),
  };
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.getByRole("button", { name: "Next style" }).click();
  const after = {
    theme: await page.locator("html").getAttribute("data-theme"),
    style: await page
      .getByRole("status")
      .filter({ hasText: /style \d+ of 14/ })
      .textContent(),
  };
  await page.getByRole("button", { name: "Menu" }).click();
  const menuOpened = await page.getByRole("button", { name: "Close menu" }).getAttribute("aria-expanded");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Our Story" }).click();
  await page.waitForURL("**/about");
  await page.getByRole("heading", { name: "Bringing Stories Together." }).waitFor();
  const aboutOpened = new URL(page.url()).pathname === "/about";
  await page.goto(base, { waitUntil: "networkidle" });
  await page
    .locator("#feed")
    .getByRole("button", { name: /^Save .* to shortlist$/ })
    .first()
    .click();
  const shortlistCount = await page.locator("body > header").getByText("Shortlist 1/3").count();
  const card = page.locator("#locations .ltile").first();
  console.log(
    JSON.stringify({
      url: base,
      status: response?.status(),
      before,
      after,
      menuOpened,
      aboutOpened,
      shortlistCount,
      locationClass: await page
        .locator("#locations .lgrid, #locations .lgridtwo")
        .first()
        .getAttribute("class"),
      locationCard: await card.boundingBox(),
      errors: errors.slice(0, 5),
      failures: failures.slice(0, 8),
    }),
  );
  if (
    response?.status() !== 200 ||
    before.theme === after.theme ||
    before.style === after.style ||
    menuOpened !== "true" ||
    !aboutOpened ||
    shortlistCount !== 1 ||
    errors.length ||
    failures.length
  )
    process.exitCode = 1;
} finally {
  await browser.close();
}
