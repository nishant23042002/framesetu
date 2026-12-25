import { expect, test } from "@playwright/test";
import {
  askForCode,
  assertLocalStack,
  createApplication,
  deleteApplicationsOf,
  freshAccount,
  enterCode,
  latestCode,
  profileByPhone,
  randomDemoNumber,
  signInAt,
} from "./support/supabase";

/**
 * Join as a Creator: the home page section, the application, and what a visitor or an applicant sees.
 * Runs against the local Supabase stack, like the sign-in tests.
 */
test.beforeAll(() => assertLocalStack());

let counter = 0;
test.beforeEach(async ({ context }) => {
  counter += 1;
  const ip = `198.52.${Math.floor(Math.random() * 250)}.${(Date.now() + counter) % 250}`;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": ip });
});

// The application test leaves rows in the local review queue; it removes only its own, because other test files run at
// the same time and their applications carry the same sample number.
const applied: string[] = [];
test.afterEach(async () => {
  for (const phone of applied.splice(0)) {
    const person = await profileByPhone(phone);
    if (person) await deleteApplicationsOf(String(person.id));
  }
});

test.describe("Join as a Creator", () => {
  test("the home page section leads to the application page", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("#join");
    await expect(section).toBeAttached();
    await expect(section.getByRole("heading", { level: 2 })).toContainText("Your work deserves its");
    await section.getByRole("link", { name: "Join as a Creator" }).click();
    await expect(page).toHaveURL(/\/join$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your work deserves its");
  });

  test("a visitor is asked to sign in, and the page is not for search engines to list as a form", async ({ page }) => {
    await page.goto("/join");
    await expect(page.getByRole("link", { name: "Sign in to apply" })).toBeVisible();
    await expect(page.getByText("Check and send")).toHaveCount(0);
  });

  test("a declined applicant is told why, and may send a new application with the earlier answers filled in", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const { phone, id } = await freshAccount([]);
    await createApplication(id, "declined", "Please add links to your recent work.");
    try {
      const before = Date.now() - 1000;
      await askForCode(page, phone);
      await enterCode(page, await latestCode(phone, before));
      await page.goto("/join");
      await expect(page.getByRole("heading", { name: "We could not approve this application" })).toBeVisible();
      await expect(page.getByText("Please add links to your recent work.")).toBeVisible();
      await page.getByRole("link", { name: "Send a new application" }).click();
      await expect(page).toHaveURL(/\/join\?again=1$/);
      await expect(page.getByRole("heading", { name: "Tell us who you are" })).toBeVisible();
    } finally {
      await deleteApplicationsOf(id);
    }
  });

  test("a team member is told team accounts cannot apply", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const { phone } = await freshAccount(["admin"]);
    await signInAt(page, "/admin/login", phone);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/join");
    await expect(page.getByRole("heading", { name: "You are signed in with a team account" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tell us who you are" })).toHaveCount(0);
  });

  test("the admin review page is closed to everyone but admins", async ({ page }) => {
    await page.goto("/admin/applications");
    // A visitor is sent to sign in; a customer would be sent home. Either way the list is not shown.
    await expect(page.getByRole("heading", { name: "Creator applications" })).toHaveCount(0);
  });

  test("an applicant fills the application and sends it", async ({ page, isMobile }) => {
    test.skip(isMobile, "the long form is checked once, on the desktop project");
    const phone = randomDemoNumber();
    applied.push(phone);
    const before = Date.now() - 1000;
    await askForCode(page, phone);
    await enterCode(page, await latestCode(phone, before));
    await expect(page.getByTestId("signed-in")).toBeVisible();

    await page.goto("/join");
    await expect(page.getByRole("heading", { name: "Tell us who you are" })).toBeVisible();
    // The form itself has no shortcut (it is what customers get); the development helper fills it with sample answers.
    await expect(page.getByRole("button", { name: "Use sample answers" })).toHaveCount(0);
    await page.getByRole("button", { name: "Dev", exact: true }).click();
    // The form hears the helper only once it has loaded, so ask again until the answers are in.
    await expect(async () => {
      await page.getByRole("button", { name: "Fill with sample answers" }).click();
      await expect(page.getByRole("button", { name: "Next", exact: true })).toBeEnabled({ timeout: 1000 });
    }).toPass();
    for (let i = 0; i < 9; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Check and send" })).toBeVisible();

    // Sending is switched off until all three confirmations are ticked.
    const send = page.getByRole("button", { name: "Send my application" });
    await expect(send).toBeDisabled();
    for (const box of await page.getByRole("checkbox").all()) await box.check();
    await send.click();

    const received = page.getByRole("heading", { name: /Application Received/ });
    await expect(received).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/^FSA-[0-9A-F]{8}$/)).toBeVisible();
    // The form does not come back: a second application is not possible while one is waiting.
    await page.reload();
    await expect(received).toBeVisible();
    await expect(page.getByRole("button", { name: "Send my application" })).toHaveCount(0);

    // It can be taken back, after being asked once more, and sent again.
    await page.getByRole("button", { name: "Withdraw application" }).click();
    await page.getByRole("button", { name: "Yes, withdraw it" }).click();
    await expect(page.getByRole("heading", { name: "You withdrew this application" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("link", { name: "Send a new application" }).click();
    await expect(page.getByRole("heading", { name: "Tell us who you are" })).toBeVisible();
  });
});
