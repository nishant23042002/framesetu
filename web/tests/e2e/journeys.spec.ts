import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  ageSignIn,
  askForCode,
  assertLocalStack,
  createApplication,
  createCreatorProfile,
  createReport,
  creatorIdOfUser,
  deleteApplicationsOf,
  deleteCreatorProfile,
  deleteReportsAbout,
  deleteStylesNamedLike,
  enterCode,
  freshAccount,
  hideDevHelper,
  latestCode,
  randomDemoNumber,
  setCreatorStatus,
  signInAt,
} from "./support/supabase";

/**
 * Whole journeys, in both themes, on the desktop and on a 375px phone: a customer, a creator from application to
 * approval (with a round of changes), and the team doing its work. Runs against the local Supabase stack.
 */
test.beforeAll(() => assertLocalStack());
test.describe.configure({ timeout: 180_000 });

const PHONE = { width: 375, height: 812 };
const THEMES = ["light", "dark"] as const;
type Theme = (typeof THEMES)[number];

let n = 0;
const address = () => ({ "x-forwarded-for": `198.90.${Math.floor(Math.random() * 250)}.${(Date.now() + ++n) % 250}` });
test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders(address());
});

const made: { users: string[]; creators: string[]; styles: string[] } = { users: [], creators: [], styles: [] };
test.afterEach(async () => {
  for (const id of made.creators.splice(0)) {
    await deleteReportsAbout(id);
    await deleteCreatorProfile(id);
  }
  for (const id of made.users.splice(0)) {
    const creator = await creatorIdOfUser(id);
    if (creator) await deleteCreatorProfile(creator);
    await deleteApplicationsOf(id);
  }
  for (const prefix of made.styles.splice(0)) await deleteStylesNamedLike(prefix);
});

/** The theme and, on the phone project, the narrowest supported width. */
async function set(page: Page, theme: Theme, isMobile: boolean) {
  if (isMobile) await page.setViewportSize(PHONE);
  await page.addInitScript((t) => localStorage.setItem("fs-theme", t), theme);
  await hideDevHelper(page);
}

function watch(page: Page, problems: string[]) {
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text().slice(0, 300)}`);
  });
  page.on("pageerror", (e) => problems.push(`exception: ${e.message.slice(0, 300)}`));
}

async function visit(page: Page, path: string, theme: Theme) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${path} must not scroll sideways`).toBeLessThanOrEqual(0);
}

async function publicSignIn(page: Page, phone: string) {
  const before = Date.now() - 1000;
  await askForCode(page, phone);
  await enterCode(page, await latestCode(phone, before));
  await expect(page.getByTestId("signed-in")).toBeVisible();
}

async function teamPage(browser: Browser, page: Page, theme: Theme, isMobile: boolean) {
  const context = await browser.newContext({ viewport: page.viewportSize(), extraHTTPHeaders: address() });
  const team = await context.newPage();
  await set(team, theme, isMobile);
  return { context, team };
}

for (const theme of THEMES) {
  test.describe(`${theme} theme`, () => {
    test("a customer signs in, says their name, sees their account and signs out", async ({ page, isMobile }) => {
      await set(page, theme, isMobile);
      const problems: string[] = [];
      watch(page, problems);
      await publicSignIn(page, randomDemoNumber());
      const card = page.getByTestId("signed-in");
      await expect(card.getByRole("heading", { name: "Welcome to FRAMESETU" })).toBeVisible();
      await card.getByLabel("Your name").fill("Asha Kulkarni");
      await card.getByRole("button", { name: "Save name" }).click();
      await expect(card.getByText("Thanks, Asha. Your name is saved.")).toBeVisible();

      await visit(page, "/account", theme);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Asha Kulkarni");
      // Each tile says where its part stands, and opens it.
      await page.getByRole("tab", { name: /^Profile/ }).click();
      await expect(page.getByLabel("Full name")).toHaveValue("Asha Kulkarni");
      // The header knows the name too.
      if (!isMobile) await expect(page.locator("header").getByRole("button", { name: /^Your account/ })).toContainText("Asha");

      await page.locator("main").getByRole("button", { name: "Sign out" }).click();
      await page.waitForURL((url) => url.pathname === "/");
      await page.goto("/account");
      await expect(page).toHaveURL(/\/sign-in/);
      expect(problems, problems.join("\n")).toEqual([]);
    });

    test("a creator applies, is asked for a change, resubmits and is approved", async ({ page, browser, isMobile }) => {
      await set(page, theme, isMobile);
      const applicant = await freshAccount([]);
      const admin = await freshAccount(["admin"]);
      made.users.push(applicant.id);
      const business = `Journey ${theme} ${Date.now() % 10_000_000}`;

      await publicSignIn(page, applicant.phone);
      await visit(page, "/join", theme);
      // What the helper's "Fill with sample answers" button does.
      await page.evaluate(() => window.dispatchEvent(new Event("framesetu:dev-fill")));
      await expect(page.getByLabel(/Business or display name/)).not.toHaveValue("");
      await page.getByLabel(/Business or display name/).fill(business);
      const toTheEnd = async () => {
        for (let i = 0; i < 12; i++) {
          if (await page.getByRole("heading", { name: "Check and send" }).isVisible()) break;
          await page.getByRole("button", { name: "Next", exact: true }).click();
        }
        for (const box of await page.getByRole("checkbox").all()) await box.check();
      };
      await toTheEnd();
      await page.getByRole("button", { name: "Send my application" }).click();
      await expect(page.getByRole("heading", { name: /Application Received/ })).toBeVisible({ timeout: 20_000 });

      // ---- the team asks for a change ----
      const { context, team } = await teamPage(browser, page, theme, isMobile);
      await signInAt(team, "/admin/login", admin.phone);
      await expect(team).toHaveURL(/\/admin$/);
      await visit(team, `/admin/applications?q=${encodeURIComponent(business)}`, theme);
      await team.getByRole("link", { name: new RegExp(business) }).first().click();
      await team.getByText("Suggest improvements and send it back").click();
      await team.locator('textarea[name="feedback_you"]').fill("Please use your registered business name.");
      await team.getByRole("button", { name: "Send back for changes" }).click();
      await expect(team.getByText("Sent back. The creator can see what to change.")).toBeVisible({ timeout: 20_000 });

      // ---- the applicant sees what to change, changes it and resubmits ----
      await visit(page, "/join", theme);
      await expect(page.getByRole("heading", { name: "The team asked for a few changes" })).toBeVisible();
      await page.getByRole("button", { name: "Open this step" }).click();
      await expect(page.getByRole("note").filter({ hasText: "Please use your registered business name." })).toBeVisible();
      await page.getByLabel(/Business or display name/).fill(`${business} Films`);
      await toTheEnd();
      await page.getByRole("button", { name: "Resubmit application" }).click();
      await expect(page.getByRole("heading", { name: /Application Received/ })).toBeVisible({ timeout: 20_000 });
      await expect(page.getByText("sent 2 times")).toBeVisible();

      // ---- the team checks it and approves ----
      await team.reload();
      await team.waitForLoadState("networkidle");
      const checklist = team.getByRole("form", { name: "Authenticity checklist" });
      await expect(checklist.getByRole("checkbox")).toHaveCount(5);
      for (const box of await checklist.getByRole("checkbox").all()) await box.check();
      await team.getByRole("button", { name: "Save checklist" }).click();
      await expect(team.getByText("Checklist saved.")).toBeVisible({ timeout: 20_000 });
      const approve = team.getByRole("button", { name: "Approve and create the draft profile" });
      // The page has caught up with the saved checklist: approving no longer asks about unticked checks.
      await expect(approve).not.toHaveAttribute("data-confirm", /./);
      await approve.click();
      await expect(team.getByText(/^Approved\./)).toBeVisible({ timeout: 20_000 });
      await context.close();

      // ---- the applicant is a creator now ----
      await visit(page, "/creator", theme);
      await expect(page).toHaveURL(/\/creator$/);
      await expect(page.getByText("Your profile is filled in")).toBeVisible();
    });

    test("the team works in the console, and a new code is asked for without losing anything", async ({ page, isMobile }) => {
      test.skip(isMobile, "the console's forms are the same on a phone; its screens are checked there below");
      await set(page, theme, false);
      const admin = await freshAccount(["admin"]);
      const person = await freshAccount([]);
      const owner = await freshAccount([]);
      const business = `Console Journey ${theme} ${Date.now() % 10_000_000}`;
      const creator = await createCreatorProfile(owner.id, business);
      made.creators.push(creator.id);
      await setCreatorStatus(creator.id, "approved");
      const styleName = `E2E ${theme} ${Date.now() % 10_000_000}`;
      made.styles.push(`E2E ${theme}`);

      await signInAt(page, "/admin/login", admin.phone);
      const signedInAt = Date.now();
      await expect(page).toHaveURL(/\/admin$/);

      // Taxonomy: add, rename, delete.
      await visit(page, "/admin/taxonomy?tab=styles", theme);
      await page.getByText("Add a style").click();
      const add = page.locator("form[aria-label='Add a style']");
      await add.getByLabel("Name (English)").fill(styleName);
      await add.getByRole("button", { name: "Add", exact: true }).click();
      await expect(page.locator(".pt-rows").getByText(styleName, { exact: true })).toBeVisible({ timeout: 20_000 });
      await page.locator(".pt-rows summary", { hasText: styleName }).click();
      const edit = page.locator(`form[aria-label='Edit ${styleName}']`);
      await edit.getByLabel("Name (English)").fill(`${styleName} renamed`);
      await edit.getByRole("button", { name: "Save" }).click();
      await expect(page.locator(".pt-rows").getByText(`${styleName} renamed`, { exact: true })).toBeVisible({ timeout: 20_000 });
      const renamed = page.locator(`form[aria-label='Edit ${styleName} renamed']`);
      if (!(await renamed.isVisible())) await page.locator(".pt-rows summary", { hasText: `${styleName} renamed` }).click();
      await renamed.getByRole("button", { name: "Delete" }).click();
      await page.locator("dialog[open]").getByRole("button", { name: "Delete" }).click();
      await expect(page.locator(".pt-rows").getByText(`${styleName} renamed`, { exact: true })).toHaveCount(0, { timeout: 20_000 });

      // Users: rename somebody, make them a moderator.
      await visit(page, `/admin/users?q=${person.phone.slice(3)}`, theme);
      await page.locator(".pt-rows a").first().click();
      await page.getByRole("textbox", { name: "Display name" }).fill("Journey Person");
      await page.getByRole("button", { name: "Save name" }).click();
      await expect(page.getByRole("heading", { name: "Journey Person" })).toBeVisible({ timeout: 20_000 });
      await page.getByRole("checkbox", { name: /^Moderator/ }).check();
      await page.getByRole("button", { name: "Save roles" }).click();
      await page.locator("dialog[open]").getByRole("button", { name: "Save roles" }).click();
      await expect(page.locator(".pt-row .pt-chip", { hasText: "Moderator" })).toBeVisible({ timeout: 20_000 });

      // Creators: change a detail.
      await visit(page, `/admin/creators/${creator.id}`, theme);
      await page.getByLabel("One-line speciality").fill("Checked by the team");
      await page.getByRole("button", { name: "Save details" }).click();
      await expect(page.locator(".pt-toasts p").first()).toBeVisible({ timeout: 20_000 });
      await page.reload();
      await expect(page.getByLabel("One-line speciality")).toHaveValue("Checked by the team");

      // Reports: a complaint is read and dismissed.
      const reason = `Journey report ${styleName}`;
      await createReport(creator.id, reason);
      await visit(page, "/admin/reports", theme);
      await page.getByRole("region", { name: reason }).getByRole("button", { name: "Dismiss" }).click();
      await expect(page.getByRole("region", { name: reason })).toHaveCount(0, { timeout: 20_000 });
      await visit(page, "/admin/reports?tab=dismissed", theme);
      await expect(page.getByRole("region", { name: reason })).toBeVisible();

      // Settings and the log.
      await visit(page, "/admin/settings", theme);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await visit(page, "/admin/audit?target=user_roles", theme);
      await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();

      // A decision with a written reason, after the code has grown old: the console asks again and keeps the reason.
      await visit(page, `/admin/creators/${creator.id}`, theme);
      await page.getByLabel("Reason (needed to suspend)").fill("Looking into a complaint.");
      // The sign-in service sends a number one code every 30 seconds.
      await page.waitForTimeout(Math.max(0, 31_000 - (Date.now() - signedInAt)));
      ageSignIn(admin.id, 20);
      await page.getByRole("button", { name: "Suspend the page" }).click();
      await page.locator("dialog[open]").getByRole("button", { name: "Suspend" }).click();
      const reauth = page.getByTestId("reauth");
      await expect(reauth).toBeVisible({ timeout: 20_000 });
      await expect(page.getByLabel("Reason (needed to suspend)")).toHaveValue("Looking into a complaint.");
      const before = Date.now() - 1000;
      await reauth.getByRole("button", { name: "Send me a code" }).click();
      await page.locator("#reauth-code").fill(await latestCode(admin.phone, before));
      await expect(page.getByRole("button", { name: "Put it back on the website" })).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText("Reason given: Looking into a complaint.")).toBeVisible();
    });

    test("every account and console screen fits and stays quiet", async ({ page, browser, isMobile }) => {
      await set(page, theme, isMobile);
      const problems: string[] = [];
      watch(page, problems);
      const applicant = await freshAccount([]);
      made.users.push(applicant.id);
      await createApplication(applicant.id, "submitted", null);
      await publicSignIn(page, applicant.phone);
      for (const path of ["/account", "/join"]) await visit(page, path, theme);
      expect(problems, problems.join("\n")).toEqual([]);

      const admin = await freshAccount(["admin", "moderator", "verifier"]);
      const { context, team } = await teamPage(browser, page, theme, isMobile);
      watch(team, problems);
      await signInAt(team, "/admin/login", admin.phone);
      await expect(team).toHaveURL(/\/admin$/);
      const screens = ["", "/applications", "/pages", "/photos", "/creators", "/users", "/subscriptions", "/taxonomy", "/settings", "/reports", "/audit", "/account"];
      for (const screen of screens) await visit(team, `/admin${screen}`, theme);
      await visit(team, "/admin/applications?tab=submitted", theme);
      await team.locator(".pt-rows a, .pt-table a").first().click();
      await team.waitForLoadState("networkidle");
      await expect(team.getByRole("heading", { level: 1 })).toBeVisible();
      await context.close();
      expect(problems, problems.join("\n")).toEqual([]);
    });
  });
}
