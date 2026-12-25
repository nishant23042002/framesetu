import { expect, test, type Page } from "@playwright/test";
import {
  askForCode,
  assertLocalStack,
  createCreatorProfile,
  deleteApplicationsOf,
  deleteCreatorProfile,
  enterCode,
  freshAccount,
  latestCode,
  randomDemoNumber,
  signInAt,
} from "./support/supabase";

/**
 * The browser console must stay clean. Every important page is opened as each kind of person (visitor, customer,
 * applicant, creator, team) and the test fails on any console error or warning, or any uncaught exception. React's
 * own mistakes (a repeated key, a mismatch between the server's page and the browser's) only show in a development
 * server, so for the full check run it against one: `PLAYWRIGHT_REUSE=1 PLAYWRIGHT_PORT=3000 pnpm exec playwright test console`.
 * Against the production build it still catches real errors, such as a failed script or an exception.
 */
test.beforeAll(() => assertLocalStack());
test.describe.configure({ timeout: 120_000 });

let n = 0;
test.beforeEach(async ({ context }) => {
  n += 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `198.70.${Math.floor(Math.random() * 250)}.${(Date.now() + n) % 250}` });
});

const created: string[] = [];
const applicants: string[] = [];
test.afterEach(async () => {
  for (const id of created.splice(0)) await deleteCreatorProfile(id);
  for (const id of applicants.splice(0)) await deleteApplicationsOf(id);
});

/** Collects what the page prints to the console (errors and warnings) and any uncaught exception. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text().slice(0, 300)} (${m.location().url.replace(/^https?:\/\/[^/]+/, "")})`);
  });
  page.on("pageerror", (e) => problems.push(`exception: ${e.message.slice(0, 300)}`));
  return problems;
}

async function visit(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

async function publicSignIn(page: Page, phone: string) {
  const before = Date.now() - 1000;
  await askForCode(page, phone);
  await enterCode(page, await latestCode(phone, before));
  await expect(page.getByTestId("signed-in")).toBeVisible();
}

test.describe("the console stays clean", () => {
  test("for a visitor: the public pages, the search, the sign-in window and the studio preview", async ({ page }) => {
    const problems = watch(page);
    // (Not the style guide: it switches every unbuilt feature on to show the full header, so it links to pages that do not exist yet.)
    for (const path of ["/", "/about", "/join", "/dev/creator-studio"]) await visit(page, path);

    // The sign-in window, both steps.
    await visit(page, "/");
    await askForCode(page, randomDemoNumber());
    await page.keyboard.press("Escape");

    // The things people play with on the home page: the search palette, the shortlist, the quick tools and the theme.
    await visit(page, "/");
    await page.keyboard.press("Control+k");
    await page.keyboard.type("wed");
    await page.keyboard.press("Escape");
    await page.locator("button.save").first().scrollIntoViewIfNeeded();
    await page.locator("button.save").first().click({ force: true });
    await page.getByRole("button", { name: "Quick tools" }).click();
    const theme = page.getByRole("button", { name: /Switch to (dark|light)/ });
    if (await theme.count()) await theme.first().click();
    // The phone's menu.
    const menu = page.getByRole("button", { name: "Menu", exact: true });
    if (await menu.isVisible()) {
      await menu.click();
      await page.keyboard.press("Escape");
    }

    // A public creator page, found from the home page's own links.
    await visit(page, "/");
    const href = await page.locator('a[href^="/creators/"]').first().getAttribute("href");
    if (href) await visit(page, href);

    expect(problems, problems.join("\n")).toEqual([]);
  });

  test("for an applicant: the whole application form, step by step", async ({ page, isMobile }) => {
    test.skip(isMobile, "the long form is checked once, on the desktop project");
    const { phone, id } = await freshAccount([]);
    applicants.push(id);
    const problems = watch(page);
    await publicSignIn(page, phone);
    await visit(page, "/join");
    await expect(page.getByRole("heading", { name: "Tell us who you are" })).toBeVisible();
    await page.getByRole("button", { name: "Dev", exact: true }).click();
    await page.getByRole("button", { name: "Fill with sample answers" }).click();
    // Typing in a suggestion field (places, gear) draws its list.
    const base = page.getByLabel("Base town");
    if (await base.count()) {
      await base.fill("Rat");
      await base.press("Enter");
    }
    for (let i = 0; i < 9; i++) await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Check and send" })).toBeVisible();
    expect(problems, problems.join("\n")).toEqual([]);
  });

  test("for a creator: the header menu and every page of the Creator Studio", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const { phone, id: userId } = await freshAccount([]);
    const { id } = await createCreatorProfile(userId, `Console Test ${Date.now() % 100000}`);
    created.push(id);
    const problems = watch(page);
    await publicSignIn(page, phone);
    await visit(page, "/about");
    for (const path of ["/creator", "/creator/my-page", "/creator/profile", "/creator/packages", "/creator/photos", "/creator/enquiries", "/creator/subscription", "/join"]) await visit(page, path);
    // The profile editor's places and tag fields.
    await visit(page, "/creator/profile");
    const places = page.getByLabel("Search a place");
    if (await places.count()) await places.fill("Rat");
    expect(problems, problems.join("\n")).toEqual([]);
  });

  test("for the team: the console, the application queue, the photo queue and the page queue", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const { phone } = await freshAccount(["admin", "moderator", "verifier"]);
    const problems = watch(page);
    await signInAt(page, "/admin/login", phone);
    await expect(page).toHaveURL(/\/admin$/);
    for (const path of ["/admin", "/admin/applications", "/admin/photos", "/admin/pages", "/admin/subscriptions"]) await visit(page, path);
    expect(problems, problems.join("\n")).toEqual([]);
  });
});
