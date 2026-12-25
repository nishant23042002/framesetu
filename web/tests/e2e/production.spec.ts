import { expect, test, type Browser, type Page } from "@playwright/test";
import sharp from "sharp";
import {
  assertLocalStack,
  createEmailStaff,
  creatorIdOfUser,
  deleteApplicationsOf,
  deleteCreatorProfile,
  enterCode,
  latestEmailCode,
  profileByEmail,
} from "./support/supabase";

/**
 * The site as it runs for real: APP_ENV=production, so no developer pages or helper, the strict headers, and no
 * text messages (no provider is connected), which makes email the way in. Skipped unless a production-mode build
 * is being served:
 *
 *   APP_ENV=production pnpm build
 *   APP_ENV=production OTP_LIMITS=on pnpm exec next start --port 3101
 *   PRODUCTION_CHECK=1 PLAYWRIGHT_PORT=3101 PLAYWRIGHT_REUSE=1 pnpm exec playwright test production.spec.ts --project=desktop
 */
test.skip(process.env.PRODUCTION_CHECK !== "1", "needs a production-mode server");
test.beforeAll(() => assertLocalStack());
test.describe.configure({ timeout: 300_000 });

let n = 0;
const address = () => ({ "x-forwarded-for": `198.95.${Math.floor(Math.random() * 250)}.${(Date.now() + ++n) % 250}` });
test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders(address());
});

const people: string[] = [];
test.afterEach(async () => {
  for (const id of people.splice(0)) {
    const creator = await creatorIdOfUser(id);
    if (creator) await deleteCreatorProfile(creator);
    await deleteApplicationsOf(id);
  }
});

test("developer pages do not exist and the security headers are on", async ({ request, page }) => {
  for (const path of ["/dev/outbox", "/dev/styleguide", "/dev/creator-studio"]) expect((await request.get(path)).status(), path).toBe(404);
  const home = (await request.get("/")).headers();
  expect(home["x-frame-options"]).toBe("DENY");
  expect(home["strict-transport-security"]).toContain("max-age=");
  expect(home["x-content-type-options"]).toBe("nosniff");
  expect(home["x-robots-tag"]).toBeUndefined();
  const console_ = await request.get("/admin", { maxRedirects: 0 });
  expect(console_.status()).toBeGreaterThanOrEqual(300);
  expect(console_.headers()["location"]).toContain("/admin/login");

  await page.goto("/sign-in");
  await expect(page.getByText("Text-message codes are not switched on yet, so we email your code.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Dev", exact: true })).toHaveCount(0);
});

async function emailSignIn(page: Page, path: string, email: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Get code" }).click();
  await expect(page.getByLabel("6-digit code")).toBeVisible({ timeout: 20_000 });
  await enterCode(page, await latestEmailCode(email));
}

async function another(browser: Browser) {
  const context = await browser.newContext({ extraHTTPHeaders: address() });
  return { context, page: await context.newPage() };
}

const photo = (i: number) =>
  sharp({ create: { width: 1200, height: 900, channels: 3, background: { r: (i * 41) % 255, g: (i * 87) % 255, b: (i * 59) % 255 } } })
    .composite([{ input: Buffer.from(`<svg width="1200" height="900"><circle cx="${110 + i * 95}" cy="430" r="${55 + i * 6}" fill="white"/></svg>`) }])
    .png()
    .toBuffer();

test("email codes only: apply, the team confirms the number, the page goes live", async ({ page, browser }) => {
  const stamp = Date.now();
  const email = `maker-${stamp}@test.example`;
  const adminEmail = `team-${stamp}@test.example`;
  const business = `Email Frames ${stamp % 10_000_000}`;
  await createEmailStaff(adminEmail, ["admin", "moderator", "verifier"]);

  // ---- a new person signs in by email and applies ----
  await emailSignIn(page, "/sign-in?next=%2Fjoin", email);
  // Signing in from "Join" goes straight into the form.
  await expect(page.getByRole("heading", { name: "Tell us who you are" })).toBeVisible({ timeout: 20_000 });
  const person = await profileByEmail(email);
  people.push(String(person!.id));
  expect(person!.email_verified_at, "the email counts as verified").toBeTruthy();
  expect(person!.phone_verified_at, "no mobile is claimed to be verified").toBeNull();
  const next = () => page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("radio", { name: "Individual artist" }).check();
  await page.getByRole("button", { name: /^Photography/ }).click();
  await page.getByRole("textbox", { name: /Business or display name/ }).fill(business);
  await page.getByRole("textbox", { name: /Contact person/ }).fill("Email Maker");
  await next();
  await page.getByLabel("Mobile number 1").fill("9000000009");
  await next();
  await page.getByLabel("Base town").fill("Alibag");
  await page.getByLabel("Base town").press("Enter");
  await page.getByLabel("Search a place").fill("Alibag");
  await page.getByRole("button", { name: "Alibag", exact: true }).first().click();
  await page.getByRole("button", { name: "At the customer's venue" }).click();
  await next();
  await page.getByRole("button", { name: "Wedding", exact: true }).click();
  await next();
  await page.getByLabel("Type it your way").fill("25000");
  await next();
  await next(); // gear and teaching: nothing
  await next(); // about: nothing
  await page.getByPlaceholder("https://").first().fill("https://example.com/my-work");
  await next();
  await next(); // proof: optional
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByRole("button", { name: "Send my application" }).click();
  await expect(page.getByRole("heading", { name: /Application Received/ })).toBeVisible({ timeout: 20_000 });

  // ---- the team, by email too: the number was typed, so a person confirms it ----
  const team = await another(browser);
  await emailSignIn(team.page, "/admin/login", adminEmail);
  await expect(team.page).toHaveURL(/\/admin$/);
  await team.page.goto(`/admin/applications?q=${encodeURIComponent(business)}`);
  await team.page.getByRole("link", { name: new RegExp(business) }).first().click();
  await expect(team.page.getByText("Text messages are off, so this is how their mobile gets confirmed.", { exact: false })).toBeVisible();
  await team.page.getByRole("checkbox", { name: /I called/ }).check();
  await team.page.getByRole("button", { name: "Approve and create the draft profile" }).click();
  await team.page.locator("dialog[open]").getByRole("button", { name: "Approve" }).click();
  await expect(team.page.getByText(/^Approved\./)).toBeVisible({ timeout: 20_000 });

  // ---- the creator builds the page ----
  await page.goto("/creator/photos");
  for (let i = 0; i < 8; i++) {
    await page.locator('input[type="file"]').setInputFiles({ name: `p${i}.png`, mimeType: "image/png", buffer: await photo(i) });
    await page.getByLabel("Describe it in a few words").fill(`Email test photo ${i + 1}`);
    await page.getByRole("button", { name: "Upload photo" }).click();
    await expect(page.locator(".sf-grid li")).toHaveCount(i + 1, { timeout: 30_000 });
  }
  await page.goto("/creator");
  await expect(page.getByText("Your mobile number is confirmed by the team")).toBeVisible();
  await expect(page.getByText("Your email address is verified")).toBeVisible();
  // The rights declaration was already given with the application on some paths; tick it where it is asked.
  if (await page.getByRole("checkbox").count()) await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send my page for approval" }).click();
  await expect(page.getByRole("heading", { name: "Your page is with the team" })).toBeVisible({ timeout: 20_000 });

  // ---- photos, page, payment taken by hand (there are no payment keys) ----
  await team.page.goto("/admin/photos");
  for (let i = 0; i < 8; i++) {
    await team.page.locator("li", { hasText: business }).getByRole("button", { name: "Approve", exact: true }).first().click();
    await expect(team.page.locator("li", { hasText: business })).toHaveCount(7 - i, { timeout: 20_000 });
  }
  await team.page.goto("/admin/pages");
  await team.page.locator("section", { hasText: business }).getByRole("button", { name: "Approve and put it on the website" }).click();
  await expect(team.page.getByText("Done: approved.").last()).toBeVisible({ timeout: 20_000 });
  await team.page.goto(`/admin/subscriptions?q=${encodeURIComponent(business)}`);
  await team.page.getByText("Record a payment or give free days").click();
  await team.page.getByLabel(`How ${business} paid`).fill("UPI test reference");
  await team.page.getByRole("button", { name: "Record payment" }).click();
  await expect(team.page.getByText("Payment recorded.")).toBeVisible({ timeout: 20_000 });

  // ---- anyone can see it now ----
  const slug = `email-frames-${stamp % 10_000_000}`;
  const visitor = await another(browser);
  await visitor.page.goto(`/creators/alibag/${slug}`);
  await expect(visitor.page.getByRole("heading", { level: 1 })).toContainText(business, { timeout: 20_000 });
  await expect(visitor.page.locator(".cs-pub-grid img")).toHaveCount(8);
  await Promise.all([team.context.close(), visitor.context.close()]);
});
