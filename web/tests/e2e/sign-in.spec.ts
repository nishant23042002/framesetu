import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { Webhook } from "standardwebhooks";
import {
  ANON_KEY,
  HOOK_SECRET,
  SUPABASE_URL,
  askForCode,
  assertLocalStack,
  createStaffUser,
  enterCode,
  openSignIn,
  latestCode,
  outboxCount,
  profileByPhone,
  randomDemoNumber,
  setRateLimitCount,
  signInAt,
} from "./support/supabase";

/**
 * Sign-in against the real local Supabase stack (pnpm db:start) and the production build of the app,
 * with the sign-in hook delivering codes to the developer outbox. Every test makes up its own
 * demo-shaped phone number so tests never meet each other's codes or limits.
 */
test.beforeAll(() => assertLocalStack());

let counter = 0;
/** Every test comes from its own made-up network address, so tests never share the per-address limit. */
let myIp = "";
test.beforeEach(async ({ context }) => {
  counter += 1;
  myIp = `198.51.${Math.floor(Math.random() * 250)}.${(Date.now() + counter) % 250}`;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": myIp });
});

const DAY = 24 * 3600;
const authCookie = async (page: import("@playwright/test").Page) =>
  (await page.context().cookies()).find((c) => /^sb-.+-auth-token/.test(c.name));

test.describe("the sign-in modal", () => {
  test("/sign-in opens the modal on the home page, labelled and comfortable on a phone", async ({ page }) => {
    await openSignIn(page, "/sign-in");
    await expect(page).toHaveURL(/\/\?signin=1/);
    const dialog = page.getByRole("dialog", { name: "Sign in", exact: true });
    await expect(dialog).toBeVisible();

    const phone = page.getByLabel("Mobile number");
    await expect(phone).toBeVisible();
    await expect(phone).toHaveAttribute("type", "tel");
    await expect(phone).toHaveAttribute("autocomplete", "tel-national");
    // 16px text stops phones zooming in; 44px is the touch target.
    expect(await phone.evaluate((el) => getComputedStyle(el).fontSize)).toMatch(/^(1[6-9]|2\d)(\.\d+)?px$/);
    const send = page.getByRole("button", { name: "Get code" });
    expect((await send.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });

  test("asks for the code in a field that takes paste and the phone's code suggestion", async ({ page }) => {
    const phone = randomDemoNumber();
    await askForCode(page, phone);
    const code = page.getByLabel("6-digit code");
    await expect(code).toHaveAttribute("autocomplete", "one-time-code");
    await expect(code).toHaveAttribute("inputmode", "numeric");
    await expect(code).toBeFocused();
    expect(await code.evaluate((el) => getComputedStyle(el).fontSize)).toMatch(/^(1[6-9]|2\d)(\.\d+)?px$/);
    await expect(page.getByText(/Sent to \+91/)).toBeVisible();
    // Resend is not ready yet: the page says how long to wait.
    await expect(
      page.getByRole("button", { name: /Resend in \d+s/ }),
    ).toBeDisabled();
  });

  test("shows plain errors for a bad number and a bad code", async ({ page }) => {
    await openSignIn(page, "/sign-in");
    await page.getByRole("button", { name: "Get code" }).click();
    await expect(page.locator("#sign-in-error")).toHaveText("Enter your mobile number.");
    await page.getByLabel("Mobile number").fill("12345");
    await page.getByRole("button", { name: "Get code" }).click();
    await expect(page.locator("#sign-in-error")).toHaveText("Enter a valid 10-digit Indian mobile number.");
    // A real-looking number that cannot be a demo number is accepted only if it is a valid mobile.
    await page.getByLabel("Mobile number").fill(randomDemoNumber());
    await page.getByRole("button", { name: "Get code" }).click();
    await page.getByLabel("6-digit code").fill("12ab");
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    await expect(page.locator("#sign-in-error")).toHaveText("Enter the 6-digit code.");
  });
});

test.describe("opening and closing the modal", () => {
  test("the Sign in tab in the phone's bottom bar opens it, and Escape closes it", async ({ page, isMobile }) => {
    test.skip(!isMobile, "the bottom bar is for phones");
    await page.goto("/about");
    await page.waitForLoadState("networkidle");
    await page.getByRole("navigation", { name: /Quick links/ }).getByRole("link", { name: "Sign in" }).click();
    await expect(page.getByRole("dialog", { name: "Sign in", exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/about$/);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL(/\/about$/);
  });

  test("the close button and the backdrop close it and take ?signin=1 out of the address", async ({
    page,
  }) => {
    await openSignIn(page, "/sign-in");
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).not.toHaveURL(/signin=1/);
  });

  test("one form: a mobile number, and an email that is optional", async ({ page }) => {
    await openSignIn(page, "/sign-in");
    await expect(page.getByLabel("Mobile number")).toBeVisible();
    await expect(page.getByLabel("Email (optional)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Email", exact: true })).toHaveCount(0);
  });

  test("the header has a Sign in button that opens the modal in place", async ({ page, isMobile }) => {
    test.skip(isMobile, "on a phone the Sign in link lives in the menu");
    await page.goto("/about");
    await expect(page.locator("header .hdr-signin")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.locator("header .hdr-signin").click();
    await expect(page.getByRole("dialog", { name: "Sign in", exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/about$/);
  });

  test("the page behind the modal does not scroll", async ({ page }) => {
    await openSignIn(page, "/sign-in");
    await expect(page.locator("html")).toHaveClass(/scroll-locked/);
    const before = await page.evaluate(() => window.scrollY);
    await page.mouse.move(10, 300);
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    await page.keyboard.press("Escape");
    await expect(page.locator("html")).not.toHaveClass(/scroll-locked/);
  });
});

test.describe("signing in", () => {
  test("a customer signs in with a code, for 30 days, with an HTTP-only cookie", async ({ page }) => {
    const phone = randomDemoNumber();
    const before = Date.now() - 1000;
    await askForCode(page, phone);
    await enterCode(page, await latestCode(phone, before));

    await expect(page.getByTestId("signed-in")).toBeVisible();
    // Someone new is welcomed and asked for their name.
    await expect(page.getByRole("heading", { name: "Welcome to FRAMESETU" })).toBeVisible();
    await expect(page.getByLabel("Your name")).toBeVisible();

    const cookie = await authCookie(page);
    expect(cookie, "the session cookie").toBeDefined();
    expect(cookie!.httpOnly).toBe(true);
    expect(cookie!.sameSite).toBe("Lax");
    const lifetime = cookie!.expires - Date.now() / 1000;
    expect(lifetime).toBeGreaterThan(30 * DAY - 300);
    expect(lifetime).toBeLessThanOrEqual(30 * DAY + 5);
    // Scripts in the page cannot read the session.
    expect(await page.evaluate(() => document.cookie)).toBe("");

    // The profile was made by the database when the number first signed up, and the phone is now verified.
    const profile = await profileByPhone(phone);
    expect(profile?.phone_verified_at).toBeTruthy();
  });

  test("a wrong code is refused, and five wrong tries lock the code until a new one is sent", async ({
    page,
  }) => {
    const phone = randomDemoNumber();
    const before = Date.now() - 1000;
    await askForCode(page, phone);
    const real = await latestCode(phone, before);
    const wrong = real === "000000" ? "111111" : "000000";

    await enterCode(page, wrong);
    await expect(page.locator("#sign-in-error")).toContainText("incorrect or has expired");
    for (let i = 0; i < 4; i++) await enterCode(page, wrong);
    // The sixth try is refused even with the right code: a new code is needed.
    await enterCode(page, real);
    await expect(page.locator("#sign-in-error")).toHaveText("Too many incorrect attempts. Request a new code.");
    await expect(page.getByTestId("signed-in")).toHaveCount(0);
  });

  test("a code sent to one number does not sign in another", async ({ page }) => {
    const a = randomDemoNumber();
    const b = randomDemoNumber();
    const before = Date.now() - 1000;
    await askForCode(page, a);
    const codeForA = await latestCode(a, before);

    const other = await page.context().newPage();
    await askForCode(other, b);
    const codeForB = await latestCode(b, before);
    test.skip(codeForA === codeForB, "the two random codes happen to be the same");
    await enterCode(other, codeForA);
    await expect(other.locator("#sign-in-error")).toBeVisible();
    await expect(other.getByTestId("signed-in")).toHaveCount(0);
  });

  test("staff get a 12-hour session, and a new code is asked for before a sensitive action", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one staff sign-in is enough; the phone project covers the form");
    const phone = randomDemoNumber();
    await createStaffUser(phone, ["admin", "verifier"]);
    // The team signs in on its own page, and lands in the console.
    await signInAt(page, "/admin/login", phone);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Good (morning|afternoon|evening)|Hello/); // "Hello" late at night

    const cookie = await authCookie(page);
    const lifetime = cookie!.expires - Date.now() / 1000;
    expect(lifetime).toBeGreaterThan(12 * 3600 - 300);
    expect(lifetime).toBeLessThanOrEqual(12 * 3600 + 5);

    // "Fresh code" mode: the form shows again, with a reason, even though a session exists.
    await page.goto("/admin/login?reauth=1");
    await expect(page.getByText("Confirm it's you with a new code to continue.")).toBeVisible();
    await expect(page.getByLabel("Mobile number")).toBeVisible();
  });

  test("goes where ?next= says, but only on this site", async ({ page }) => {
    const phone = randomDemoNumber();
    const before = Date.now() - 1000;
    await openSignIn(page, "/sign-in?next=%2Fdev%2Foutbox");
    await page.getByLabel("Mobile number").fill(phone);
    await page.getByRole("button", { name: "Get code" }).click();
    await enterCode(page, await latestCode(phone, before));
    await expect(page.getByTestId("signed-in")).toBeVisible();
    await page.getByRole("link", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/dev\/outbox$/);

    const other = randomDemoNumber();
    const before2 = Date.now() - 1000;
    await page.context().clearCookies();
    await openSignIn(page, "/sign-in?next=https%3A%2F%2Fevil.example%2F");
    await page.getByLabel("Mobile number").fill(other);
    await page.getByRole("button", { name: "Get code" }).click();
    await enterCode(page, await latestCode(other, before2));
    await expect(page.getByTestId("signed-in")).toBeVisible();
    await page.getByRole("link", { name: "Continue" }).click();
    // An outside address is never followed: it ends on this site's home page, whichever port the test runs on.
    await expect(page).toHaveURL(/^http:\/\/localhost:\d+\/$/);
  });

  test("signing out ends the session", async ({ page }) => {
    const phone = randomDemoNumber();
    const before = Date.now() - 1000;
    await askForCode(page, phone);
    await enterCode(page, await latestCode(phone, before));
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByLabel("Mobile number")).toBeVisible();
    expect(await authCookie(page)).toBeUndefined();
  });

  test("a session past its end time is dropped by the server", async ({ page }) => {
    const phone = randomDemoNumber();
    const before = Date.now() - 1000;
    await askForCode(page, phone);
    await enterCode(page, await latestCode(phone, before));
    await expect(page.getByTestId("signed-in")).toBeVisible();

    const cookies = await page.context().cookies();
    const until = cookies.find((c) => c.name === "fs_session_until");
    expect(until).toBeDefined();
    await page.context().addCookies([{ ...until!, value: String(Math.floor(Date.now() / 1000) - 10) }]);
    await openSignIn(page, "/sign-in");
    await expect(page.getByLabel("Mobile number")).toBeVisible();
    expect(await authCookie(page)).toBeUndefined();
  });
});

test.describe("the optional email", () => {
  test("is remembered in this browser so the enquiry form can fill itself in", async ({ page }) => {
    const phone = randomDemoNumber();
    const email = `playwright-${Date.now()}@test.example`;
    const before = Date.now() - 1000;
    await openSignIn(page, "/sign-in");
    await page.getByLabel("Mobile number").fill(phone);
    await page.getByLabel("Email (optional)").fill(email);
    await page.getByRole("button", { name: "Get code" }).click();
    await expect(page.getByLabel("6-digit code")).toBeVisible();
    await enterCode(page, await latestCode(phone, before));
    await expect(page.getByTestId("signed-in")).toBeVisible();
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("framesetu.contact") ?? "null"));
    expect(kept).toEqual({ phone: phone.replace(/\D/g, "").slice(-10), email });
    // Signing out reloads the page: read storage only after the new one has loaded.
    const reloaded = page.waitForEvent("load");
    await page.getByRole("button", { name: "Sign out" }).click();
    await reloaded;
    await expect.poll(() => page.evaluate(() => localStorage.getItem("framesetu.contact"))).toBeNull();
  });

  test("a bad email address is explained", async ({ page }) => {
    await openSignIn(page, "/sign-in");
    await page.getByLabel("Mobile number").fill(randomDemoNumber());
    await page.getByLabel("Email (optional)").fill("not-an-email");
    await page.getByRole("button", { name: "Get code" }).click();
    await expect(page.locator("#sign-in-error")).toHaveText("Enter a valid email address.");
  });
});

test.describe("the sign-in hook and the limits", () => {
  test("an unsigned or wrongly signed call to the hook is refused and sends nothing", async ({ request }) => {
    const phone = randomDemoNumber();
    const body = JSON.stringify({ user: { id: "x", phone: phone.slice(1) }, sms: { otp: "123456" } });
    const unsigned = await request.post("/api/hooks/send-sms", {
      data: body,
      headers: { "content-type": "application/json" },
    });
    expect(unsigned.status()).toBe(401);

    const wrongSecret = Buffer.from("not-the-real-secret-not-the-real-secret").toString("base64");
    const id = "msg_e2e";
    const now = new Date();
    const signature = new Webhook(wrongSecret).sign(id, now, body);
    const forged = await request.post("/api/hooks/send-sms", {
      data: body,
      headers: {
        "content-type": "application/json",
        "webhook-id": id,
        "webhook-timestamp": String(Math.floor(now.getTime() / 1000)),
        "webhook-signature": signature,
      },
    });
    expect(forged.status()).toBe(401);
    expect(await outboxCount(phone)).toBe(0);
  });

  test("the hook secret is set for this run", () => {
    expect(HOOK_SECRET.startsWith("v1,whsec_")).toBe(true);
  });

  // Asked of the server under test itself, so it holds whichever server the local stack's hook happens to call.
  test("the hook refuses a sixth code in an hour for one number", async ({ request }) => {
    const phone = randomDemoNumber();
    await setRateLimitCount(`otp:send:${phone}`, 5);
    const body = JSON.stringify({ user: { id: "x", phone: phone.slice(1) }, sms: { otp: "123456" } });
    const id = `msg_e2e_limit_${Date.now()}`;
    const now = new Date();
    const res = await request.post("/api/hooks/send-sms", {
      data: body,
      headers: {
        "content-type": "application/json",
        "webhook-id": id,
        "webhook-timestamp": String(Math.floor(now.getTime() / 1000)),
        "webhook-signature": new Webhook(HOOK_SECRET.replace("v1,whsec_", "")).sign(id, now, body),
      },
    });
    expect(res.ok()).toBe(false);
    expect(await outboxCount(phone)).toBe(0);
  });

  test("a sixth code in an hour for one number is refused, even by calling Supabase directly", async ({
    request,
  }) => {
    const phone = randomDemoNumber();
    await setRateLimitCount(`otp:send:${phone}`, 5);
    const direct = await request.post(`${SUPABASE_URL}/auth/v1/otp`, {
      headers: { apikey: ANON_KEY, "content-type": "application/json" },
      data: { phone, channel: "sms", create_user: true },
    });
    expect(direct.ok()).toBe(false);
    expect(await outboxCount(phone)).toBe(0);
  });

  test("too many requests from one network address are refused by the form", async ({ page }) => {
    const { createHash } = await import("node:crypto");
    await setRateLimitCount(`otp:ip:${createHash("sha256").update(myIp).digest("hex").slice(0, 16)}`, 50);
    await openSignIn(page, "/sign-in");
    await page.getByLabel("Mobile number").fill(randomDemoNumber());
    await page.getByRole("button", { name: "Get code" }).click();
    await expect(page.locator("#sign-in-error")).toHaveText(
      "Too many code requests. Try again in an hour.",
    );
  });
});

test.describe("the developer code inbox", () => {
  test("shows the code that was just sent", async ({ page }) => {
    const phone = randomDemoNumber();
    const before = Date.now() - 1000;
    await askForCode(page, phone);
    const code = await latestCode(phone, before);

    await page.goto("/dev/outbox");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Code inbox");
    const row = page.getByTestId("outbox-row").filter({ hasText: phone });
    await expect(row.getByTestId("outbox-code")).toHaveText(code);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

test.describe("accessibility of every sign-in step", () => {
  const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
  for (const theme of ["light", "dark"] as const) {
    test(`axe finds nothing on the code step and the signed-in step in ${theme} mode`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("fs-theme", t), theme);
      const phone = randomDemoNumber();
      const before = Date.now() - 1000;
      await askForCode(page, phone);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      const codeStep = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(
        codeStep.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
      ).toEqual([]);

      // With an error showing, too.
      await enterCode(page, "000000");
      await expect(page.locator("#sign-in-error")).toBeVisible();
      const withError = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(withError.violations.map((v) => v.id)).toEqual([]);

      await enterCode(page, await latestCode(phone, before));
      await expect(page.getByTestId("signed-in")).toBeVisible();
      const signedIn = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(signedIn.violations.map((v) => v.id)).toEqual([]);
    });
  }
});
