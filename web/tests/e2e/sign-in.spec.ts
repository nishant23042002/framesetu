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
  latestCode,
  latestEmailCode,
  outboxCount,
  profileByEmail,
  profileByPhone,
  randomDemoNumber,
  setRateLimitCount,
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

test.describe("the sign-in page", () => {
  test("is private, labelled and comfortable on a phone", async ({ page }) => {
    const response = await page.goto("/sign-in");
    expect(response?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in with a code");

    const phone = page.getByLabel("Mobile number");
    await expect(phone).toBeVisible();
    await expect(phone).toHaveAttribute("type", "tel");
    await expect(phone).toHaveAttribute("autocomplete", "tel-national");
    // 16px text stops phones zooming in; 44px is the touch target.
    expect(await phone.evaluate((el) => getComputedStyle(el).fontSize)).toBe("16px");
    const send = page.getByRole("button", { name: "Send code" });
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
      page.getByRole("button", { name: /You can ask for a new code in \d+ seconds/ }),
    ).toBeDisabled();
  });

  test("shows plain errors for a bad number and a bad code", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.locator("#sign-in-error")).toHaveText("Enter your mobile number.");
    await page.getByLabel("Mobile number").fill("12345");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.locator("#sign-in-error")).toHaveText("Enter a valid 10-digit Indian mobile number.");
    // A real-looking number that cannot be a demo number is accepted only if it is a valid mobile.
    await page.getByLabel("Mobile number").fill(randomDemoNumber());
    await page.getByRole("button", { name: "Send code" }).click();
    await page.getByLabel("6-digit code").fill("12ab");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("#sign-in-error")).toHaveText("Enter the 6-digit code.");
  });
});

test.describe("signing in", () => {
  test("a customer signs in with a code, for 30 days, with an HTTP-only cookie", async ({ page }) => {
    const phone = randomDemoNumber();
    const before = Date.now() - 1000;
    await askForCode(page, phone);
    await enterCode(page, await latestCode(phone, before));

    await expect(page.getByTestId("signed-in")).toBeVisible();
    await expect(page.getByText("Roles: customer")).toBeVisible();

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
    await expect(page.locator("#sign-in-error")).toContainText("not right, or it has expired");
    for (let i = 0; i < 4; i++) await enterCode(page, wrong);
    // The sixth try is refused even with the right code: a new code is needed.
    await enterCode(page, real);
    await expect(page.locator("#sign-in-error")).toHaveText("Too many wrong tries. Ask for a new code.");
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
    const before = Date.now() - 1000;
    await askForCode(page, phone);
    await enterCode(page, await latestCode(phone, before));
    await expect(page.getByTestId("signed-in")).toBeVisible();
    await expect(page.getByText(/Roles: .*admin/)).toBeVisible();

    const cookie = await authCookie(page);
    const lifetime = cookie!.expires - Date.now() / 1000;
    expect(lifetime).toBeGreaterThan(12 * 3600 - 300);
    expect(lifetime).toBeLessThanOrEqual(12 * 3600 + 5);

    // "Fresh code" mode: the form shows again, with a reason, even though a session exists.
    await page.goto("/sign-in?reauth=1&next=%2Fsign-in");
    await expect(page.getByText("For your safety, enter a new code to continue.")).toBeVisible();
    await expect(page.getByLabel("Mobile number")).toBeVisible();
  });

  test("goes where ?next= says, but only on this site", async ({ page }) => {
    const phone = randomDemoNumber();
    const before = Date.now() - 1000;
    await page.goto("/sign-in?next=%2Fdev%2Foutbox");
    await page.getByLabel("Mobile number").fill(phone);
    await page.getByRole("button", { name: "Send code" }).click();
    await enterCode(page, await latestCode(phone, before));
    await expect(page).toHaveURL(/\/dev\/outbox$/);

    const other = randomDemoNumber();
    const before2 = Date.now() - 1000;
    await page.context().clearCookies();
    await page.goto("/sign-in?next=https%3A%2F%2Fevil.example%2F");
    await page.getByLabel("Mobile number").fill(other);
    await page.getByRole("button", { name: "Send code" }).click();
    await enterCode(page, await latestCode(other, before2));
    await expect(page).toHaveURL(/localhost:3000\/sign-in$/);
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
    await page.goto("/sign-in");
    await expect(page.getByLabel("Mobile number")).toBeVisible();
    expect(await authCookie(page)).toBeUndefined();
  });
});

test.describe("email codes (the fallback while no SMS company is connected)", () => {
  test("a person signs in by email, and the email counts as verified but the number does not", async ({
    page,
  }) => {
    const email = `playwright-${Date.now()}-${Math.floor(Math.random() * 1e6)}@test.example`;
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Use email instead" }).click();
    await page.getByLabel("Email address").fill(email);
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.getByLabel("6-digit code")).toBeVisible();
    await enterCode(page, await latestEmailCode(email));
    await expect(page.getByTestId("signed-in")).toBeVisible();

    const profile = await profileByEmail(email);
    expect(profile?.email_verified_at).toBeTruthy();
    expect(profile?.phone_e164).toBeNull();
    expect(profile?.phone_verified_at).toBeNull();
  });

  test("a bad email address is explained", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Use email instead" }).click();
    await page.getByLabel("Email address").fill("not-an-email");
    await page.getByRole("button", { name: "Send code" }).click();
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
    await page.goto("/sign-in");
    await page.getByLabel("Mobile number").fill(randomDemoNumber());
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.locator("#sign-in-error")).toHaveText(
      "Too many codes were asked for. Please try again in an hour.",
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
