import { expect, test } from "@playwright/test";
import sharp from "sharp";
import {
  askForCode,
  assertLocalStack,
  createCreatorProfile,
  deleteCreatorProfile,
  createStaffUser,
  enterCode,
  latestCode,
  latestEmailCode,
  randomDemoNumber,
  signInAt,
} from "./support/supabase";

/**
 * The whole way from an approved applicant to a live page, on the local stack: verify the email, add photos,
 * send the page, the team approves the photos and the page, and the public page shows the work.
 */
test.beforeAll(() => assertLocalStack());

async function signIn(page: import("@playwright/test").Page, phone: string) {
  const before = Date.now() - 1000;
  await askForCode(page, phone);
  await enterCode(page, await latestCode(phone, before));
  await expect(page.getByTestId("signed-in")).toBeVisible();
}

/** A photo that is different every time (so the duplicate check lets all of them through). */
const photo = (i: number) =>
  sharp({ create: { width: 1200, height: 900, channels: 3, background: { r: (i * 37) % 255, g: (i * 91) % 255, b: (i * 53) % 255 } } })
    .composite([{ input: Buffer.from(`<svg width="1200" height="900"><circle cx="${100 + i * 90}" cy="450" r="${60 + i * 5}" fill="white"/></svg>`) }])
    .png()
    .toBuffer();

// A live test page must not stay on the local website afterwards, pass or fail.
let profileId: string | undefined;
test.afterEach(async () => {
  if (profileId) await deleteCreatorProfile(profileId);
  profileId = undefined;
});

test("an approved applicant goes live: email, photos, send, approve, public page", async ({ browser, isMobile }) => {
  test.skip(isMobile, "one full run on the desktop project is enough");
  test.setTimeout(240_000);

  const creatorPhone = randomDemoNumber();
  const adminPhone = randomDemoNumber();
  const creatorId = await createStaffUser(creatorPhone, []);
  await createStaffUser(adminPhone, ["admin", "moderator", "verifier"]);
  const business = `Test Frames ${Date.now() % 100000}`;
  const made = await createCreatorProfile(creatorId, business);
  const slug = made.slug;
  profileId = made.id;

  const mk = async (n: number) => {
    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `198.54.${n}.${Date.now() % 250}` } });
    return { ctx, page: await ctx.newPage() };
  };

  // ---- the creator ----
  const c = await mk(1);
  await signIn(c.page, creatorPhone);
  await c.page.goto("/creator");
  await expect(c.page.getByRole("heading", { name: "Build your page" })).toBeVisible();
  // Registration is free: nothing asks for money before the team has approved the page.
  await expect(c.page.getByText(/free/i).first()).toBeVisible();
  await expect(c.page.getByText("Your profile is filled in")).toBeVisible();

  const email = `creator-${Date.now()}@test.example`;
  await c.page.getByLabel("Your email address").fill(email);
  await c.page.getByRole("button", { name: "Send me a code" }).click();
  await expect(c.page.getByLabel(/6-digit code we emailed/)).toBeVisible({ timeout: 20_000 });
  await c.page.getByLabel(/6-digit code we emailed/).fill(await latestEmailCode(email));
  await c.page.getByRole("button", { name: "Verify" }).click();
  await expect(c.page.getByText("Your email address is verified")).toBeVisible({ timeout: 20_000 });

  // Packages and prices save to the database.
  await c.page.goto("/creator/packages");
  await c.page.waitForLoadState("networkidle");
  await c.page.getByRole("button", { name: "Add a package" }).click();
  await c.page.getByLabel("Package name").fill("Wedding day, 12 hours");
  await c.page.getByLabel("Price (₹)").fill("45000");
  await c.page.getByLabel("What is included").fill("2 photographers\n500 edited photos");
  await c.page.getByRole("button", { name: "Save package" }).click();
  await expect(c.page.getByText("Saved")).toBeVisible({ timeout: 20_000 });

  // The profile editor saves to the database and opens again with the same answers.
  await c.page.goto("/creator/profile#experience");
  await c.page.waitForLoadState("networkidle");
  await c.page.getByLabel("Speciality").fill("Candid and traditional weddings");
  await c.page.getByRole("button", { name: "Save changes" }).click();
  await expect(c.page.getByText("Saved.")).toBeVisible({ timeout: 20_000 });
  await c.page.reload();
  await expect(c.page.getByLabel("Speciality")).toHaveValue("Candid and traditional weddings");

  await c.page.goto("/creator/photos");
  await c.page.waitForLoadState("networkidle");
  for (let i = 0; i < 8; i++) {
    await c.page.locator('input[type="file"]').setInputFiles({ name: `p${i}.png`, mimeType: "image/png", buffer: await photo(i) });
    await c.page.getByLabel("Describe it in a few words").fill(`Test photo number ${i + 1}`);
    await c.page.getByRole("button", { name: "Upload photo" }).click();
    await expect(c.page.getByText("Added. The team will look at it soon.")).toBeVisible({ timeout: 30_000 });
    await expect(c.page.locator(".sf-grid li")).toHaveCount(i + 1, { timeout: 20_000 });
  }
  await expect(c.page.locator(".sf-badge", { hasText: "With the team" })).toHaveCount(8);

  await c.page.goto("/creator");
  await expect(c.page.getByText("At least 8 photos added (you have 8)")).toBeVisible();
  await c.page.getByRole("checkbox").check();
  await c.page.getByRole("button", { name: "Send my page for approval" }).click();
  await expect(c.page.getByRole("heading", { name: "Your page is with the team" })).toBeVisible({ timeout: 20_000 });

  // The page is not public yet.
  await c.page.goto(`/creators/alibag/${slug}`);
  await expect(c.page.getByText(business)).toHaveCount(0);

  // ---- the team ----
  const a = await mk(2);
  await signInAt(a.page, "/admin/login", adminPhone);
  await expect(a.page).toHaveURL(/\/admin$/);
  await a.page.goto("/admin/photos");
  for (let i = 0; i < 8; i++) {
    // Only this creator's photos (the queue can hold others').
    await a.page.locator("li", { hasText: business }).getByRole("button", { name: "Approve", exact: true }).first().click();
    await expect(a.page.getByText("Done: approved.").last()).toBeVisible({ timeout: 20_000 });
    await expect(a.page.locator("li", { hasText: business })).toHaveCount(7 - i, { timeout: 20_000 });
  }
  await a.page.goto("/admin/pages");
  await expect(a.page.getByRole("heading", { name: new RegExp(business) })).toBeVisible();
  await a.page.locator("section", { hasText: business }).getByRole("button", { name: "Approve and put it on the website" }).click();
  await expect(a.page.getByText("Done: approved.").last()).toBeVisible({ timeout: 20_000 });

  // ---- approved, but not paid: still not on the website ----
  const visitor = await mk(3);
  await visitor.page.goto(`/creators/alibag/${slug}`);
  await expect(visitor.page.getByText(business)).toHaveCount(0);

  // ---- the creator subscribes (the test checkout moves no money) ----
  await c.page.goto("/creator/subscription");
  await expect(c.page.getByText("Not started")).toBeVisible();
  await c.page.getByRole("button", { name: "Start subscription" }).click();
  await expect(c.page.getByRole("heading", { name: /^Pay ₹999/ })).toBeVisible();
  await c.page.getByRole("button", { name: /^Pay ₹999 \(test\)/ }).click();
  await expect(c.page.locator(".ch-chip").first()).toHaveText("Active", { timeout: 20_000 });
  await expect(c.page.getByText(/^FS-\d{4}-\d{6}$/)).toBeVisible();
  await c.page.goto("/creator");
  await expect(c.page.getByRole("heading", { name: "Your page is live" })).toBeVisible();

  // ---- the public page ----
  await visitor.page.goto(`/creators/alibag/${slug}`);
  await expect(visitor.page.getByRole("heading", { level: 1 })).toContainText(business);
  await expect(visitor.page.getByText("Wedding day, 12 hours")).toBeVisible();
  await expect(visitor.page.locator(".cs-pub-grid img")).toHaveCount(8);
  await expect(visitor.page.getByText("Wedding", { exact: true }).first()).toBeVisible();
  // A wrong area in the address goes to the right one.
  await visitor.page.goto(`/creators/panvel/${slug}`);
  await expect(visitor.page).toHaveURL(new RegExp(`/creators/alibag/${slug}$`));

  await Promise.all([c.ctx.close(), a.ctx.close(), visitor.ctx.close()]);
});
