import { expect, test, type Page } from "@playwright/test";
import {
  askForCode,
  assertLocalStack,
  createCreatorProfile,
  freshAccount,
  deleteCreatorProfile,
  enterCode,
  latestCode,
  randomDemoNumber,
  signInAt,
} from "./support/supabase";

/**
 * Who may go where. The team has its own door and everyone else shares the website's one sign-in (a creator is a
 * customer whose application was approved). Each area is closed to everyone it is not for. Runs against the local stack.
 */
test.beforeAll(() => assertLocalStack());

let n = 0;
test.beforeEach(async ({ context }) => {
  n += 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `198.60.${Math.floor(Math.random() * 250)}.${(Date.now() + n) % 250}` });
});

const created: string[] = [];
test.afterEach(async () => {
  for (const id of created.splice(0)) await deleteCreatorProfile(id);
});

async function publicSignIn(page: Page, phone: string) {
  const before = Date.now() - 1000;
  await askForCode(page, phone);
  await enterCode(page, await latestCode(phone, before));
}

test.describe("there are two doors: the team's own page, and the website's one sign-in", () => {
  test("a signed-out visitor is turned away to the right door, with the way back remembered", async ({ page }) => {
    await page.goto("/admin/photos");
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fphotos/);
    await expect(page.getByRole("heading", { name: "Team sign-in" })).toBeVisible();

    // Creators have no door of their own: the Creator Studio asks for the website's sign-in and comes back to it.
    await page.goto("/creator/profile");
    await expect(page).toHaveURL(/signin=1&next=%2Fcreator%2Fprofile/);
    await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
  });

  test("there is no separate creator sign-in page", async ({ page }) => {
    await page.goto("/creator/login");
    await expect(page.getByRole("heading", { name: "Creator sign-in" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
  });

  test("the team's sign-in page is private and not linked from the website", async ({ page }) => {
    const response = await page.goto("/admin/login");
    expect(response?.headers()["x-robots-tag"]).toContain("noindex");
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await page.goto("/");
    expect(await page.locator('a[href^="/admin"]').count()).toBe(0);
  });

  test("the real forms carry no development shortcuts: they only exist in the separate dev helper", async ({ page }) => {
    await page.goto("/admin/login");
    await page.waitForLoadState("networkidle");
    const form = page.locator("form.si-form");
    await expect(form.getByRole("button", { name: /Customer|Creator|Demo/ })).toHaveCount(0);
    await expect(form.getByText(/Instant sign-in|Dev code/)).toHaveCount(0);
  });
});

test.describe("the team", () => {
  test("signs in on the team page, lands in the console, and signing out closes it again", async ({ page, isMobile }) => {
    test.skip(isMobile, "the console is checked once, on the desktop project");
    const { phone } = await freshAccount(["admin"]);
    await signInAt(page, "/admin/login", phone);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("navigation", { name: "Team console" }).getByRole("link", { name: /Applications/ })).toBeVisible();
    // The console has its own frame: no public website around it.
    await expect(page.getByRole("link", { name: "Join as a Creator" })).toHaveCount(0);

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("a team member who uses the website's sign-in window is sent to the team page", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const { phone } = await freshAccount(["admin"]);
    await publicSignIn(page, phone);
    await expect(page.locator("#sign-in-error")).toContainText("This is a team account");
    // No session was left behind.
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("a moderator sees only the photo queue; the other screens do not exist for them", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const { phone } = await freshAccount(["moderator"]);
    await signInAt(page, "/admin/login", phone);
    await expect(page).toHaveURL(/\/admin$/);
    const nav = page.getByRole("navigation", { name: "Team console" });
    await expect(nav.getByRole("link", { name: /Photos to check/ })).toBeVisible();
    await expect(nav.getByRole("link", { name: /Applications/ })).toHaveCount(0);
    await page.goto("/admin/applications");
    await expect(page.getByRole("heading", { name: "Creator applications" })).toHaveCount(0);
    await page.goto("/admin/photos");
    await expect(page.getByRole("heading", { name: "Photos to check" })).toBeVisible();
  });
});

test.describe("a customer", () => {
  test("cannot use the team page, and the console and the Creator Studio are closed to them", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const phone = randomDemoNumber();
    // On the team page: refused after the code, nothing left behind.
    await signInAt(page, "/admin/login", phone);
    await expect(page.locator("#sign-in-error")).toContainText("on the FRAMESETU team");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);

    // Signed in on the website, the console is a plain 404 and the Creator Studio points to the application.
    const other = randomDemoNumber();
    await publicSignIn(page, other);
    await expect(page.getByTestId("signed-in")).toBeVisible();
    // A customer is offered the application, never a creator area.
    const done = page.getByTestId("signed-in");
    await expect(done.getByRole("link", { name: "Open Creator Studio" })).toHaveCount(0);
    await expect(done.getByRole("link", { name: "Become a creator" })).toBeVisible();
    await page.goto("/admin");
    await expect(page.getByText("Team console")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /could not be found/i })).toBeVisible();
    await page.goto("/creator");
    await expect(page).toHaveURL(/\/join$/);
  });

  test("asking for the Creator Studio while signed out ends at the application, the only way in", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const phone = randomDemoNumber();
    const before = Date.now() - 1000;
    await page.goto("/creator");
    await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
    await page.getByLabel("Mobile number").fill(phone);
    await page.getByRole("button", { name: "Get code" }).click();
    await expect(page.getByLabel("6-digit code")).toBeVisible({ timeout: 20_000 });
    await enterCode(page, await latestCode(phone, before));
    await page.getByRole("link", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/join$/);
  });

  test("the header offers a customer the way to become a creator", async ({ page, isMobile }) => {
    test.skip(isMobile, "the header button is for wider screens");
    await publicSignIn(page, randomDemoNumber());
    await page.goto("/about");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("link", { name: "Become a creator" }).first()).toBeVisible();
    // The menu holds the person and Sign out only: "Become a creator" is the button next to it, not repeated here.
    await page.getByRole("button", { name: "Your account" }).click();
    await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Become a creator" })).toHaveCount(0);
  });
});

test.describe("a creator", () => {
  test("is a customer whose application was approved: one sign-in, back where they were, the area one tap away", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const { phone, id: userId } = await freshAccount([]);
    const { id } = await createCreatorProfile(userId, `Access Test ${Date.now() % 100000}`);
    created.push(id);

    // Sign in from the header while reading the About page.
    const before = Date.now() - 1000;
    await page.goto("/about");
    await page.waitForLoadState("networkidle");
    await page.getByRole("link", { name: "Sign in" }).first().click();
    await page.getByLabel("Mobile number").fill(phone);
    await page.getByRole("button", { name: "Get code" }).click();
    await expect(page.getByLabel("6-digit code")).toBeVisible({ timeout: 20_000 });
    await enterCode(page, await latestCode(phone, before));
    await expect(page.getByTestId("signed-in")).toBeVisible();
    // "Continue" keeps them on the page they were reading; their own area is offered next to it.
    await expect(page.getByRole("link", { name: "Continue" })).toHaveAttribute("href", "/about");
    await page.getByRole("link", { name: "Open Creator Studio" }).click();
    await expect(page).toHaveURL(/\/creator$/);
    await expect(page.getByRole("navigation", { name: "Creator Studio" }).getByRole("link", { name: "Portfolio" })).toBeVisible();
    // A creator cannot see the console.
    await page.goto("/admin");
    await expect(page.getByText("Team console")).toHaveCount(0);
  });

  test("asking for their own area while signed out comes back to it after the one sign-in", async ({ page, isMobile }) => {
    test.skip(isMobile, "checked once");
    const { phone, id: userId } = await freshAccount([]);
    const { id } = await createCreatorProfile(userId, `Access Test B ${Date.now() % 100000}`);
    created.push(id);
    const before = Date.now() - 1000;
    await page.goto("/creator/photos");
    await page.getByLabel("Mobile number").fill(phone);
    await page.getByRole("button", { name: "Get code" }).click();
    await expect(page.getByLabel("6-digit code")).toBeVisible({ timeout: 20_000 });
    await enterCode(page, await latestCode(phone, before));
    await page.getByRole("link", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/creator\/photos$/);
  });

  test("the header and the application page show a creator their area, not an application", async ({ page, isMobile }) => {
    test.skip(isMobile, "the header button is for wider screens");
    const { phone, id: userId } = await freshAccount([]);
    const { id } = await createCreatorProfile(userId, `Menu Test ${Date.now() % 100000}`);
    created.push(id);
    await publicSignIn(page, phone);
    await page.goto("/about");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("link", { name: "Creator Studio" }).first()).toBeVisible();
    // The header's call to action is theirs now, not an invitation to apply.
    await expect(page.locator("header").getByRole("link", { name: "Join as a Creator" })).toHaveCount(0);
    // One way into the studio. Their account menu (notifications, account, sign out) does not repeat it.
    await expect(page.locator("header").getByRole("link", { name: "Creator Studio" })).toHaveCount(1);
    await page.getByRole("button", { name: /^Your account/ }).click();
    await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: /Notifications/ })).toBeVisible();
    await expect(page.getByRole("menuitem", { name: "Creator Studio" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    // And the invitations to apply are gone from the pages they sit on.
    await page.goto("/");
    await expect(page.locator("#join")).toHaveCount(0);
    await expect(page.locator("footer").getByRole("link", { name: /Join as a Creator/ })).toHaveCount(0);

    await page.goto("/join");
    await expect(page.getByRole("heading", { name: "You are already a creator" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open your Creator Studio" })).toBeVisible();
  });
});
