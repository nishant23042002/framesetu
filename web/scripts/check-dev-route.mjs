import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  const responses = [];
  for (let i = 0; i < 5; i++) {
    const response = await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    responses.push(response?.status());
    await page.waitForTimeout(500);
  }
  const pattern =
    /Next\.js encountered URL data outside of Suspense|hydrated but some attributes|hydration failed/i;
  const insight = errors.filter((message) => pattern.test(message));
  const overlay = await page.locator("nextjs-portal").allTextContents();
  console.log(
    JSON.stringify({
      statuses: responses,
      heading: await page.locator("h1").first().textContent(),
      hydrationOrRouteErrors: insight.length,
      errorOverlay: overlay.some((text) => pattern.test(text)),
      otherErrors: errors.filter((message) => !insight.includes(message)).slice(0, 3),
    }),
  );
  if (
    responses.some((status) => status !== 200) ||
    insight.length ||
    overlay.some((text) => pattern.test(text))
  )
    process.exitCode = 1;
} finally {
  await browser.close();
}
