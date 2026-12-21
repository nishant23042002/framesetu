import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  OTP_RULES,
  SESSION_RULES,
  buckets,
  cleanCode,
  isFreshSignIn,
  isSessionExpired,
  isStaff,
  isValidCodeShape,
  sessionLifetimeSeconds,
} from "@/lib/otp/rules";

const repo = join(__dirname, "..", "..", "..");

describe("sign-in code rules (docs/BLUEPRINT-TECHNICAL.md section 2.1)", () => {
  it("are 6 digits, 5 minutes, 5 tries, 30 seconds, 5 codes an hour", () => {
    expect(OTP_RULES).toMatchObject({
      length: 6,
      validMinutes: 5,
      maxWrongTries: 5,
      resendSeconds: 30,
      maxCodesPerHour: 5,
    });
  });

  it("match the defaults in the database and in the Supabase config", () => {
    const migrations = join(repo, "supabase", "migrations");
    const core = readFileSync(join(migrations, "20261220090027_core_tables.sql"), "utf8");
    const setting = (key: string) =>
      new RegExp(`\\('${key.replace(".", "\\.")}',\\s*'([^']+)'`).exec(core)?.[1];
    expect(setting("otp.length")).toBe(String(OTP_RULES.length));
    expect(setting("otp.valid_minutes")).toBe(String(OTP_RULES.validMinutes));
    expect(setting("otp.max_wrong_tries")).toBe(String(OTP_RULES.maxWrongTries));
    expect(setting("otp.resend_seconds")).toBe(String(OTP_RULES.resendSeconds));
    expect(setting("otp.max_codes_per_hour")).toBe(String(OTP_RULES.maxCodesPerHour));
    expect(setting("session.customer_days")).toBe(String(SESSION_RULES.customerDays));
    expect(setting("session.admin_hours")).toBe(String(SESSION_RULES.staffHours));
    expect(setting("session.fresh_otp_minutes")).toBe(String(SESSION_RULES.freshOtpMinutes));

    // supabase/config.jsonc: comments are allowed in that file, so read the numbers by pattern.
    const config = readFileSync(join(repo, "supabase", "config.jsonc"), "utf8");
    expect(config).toMatch(
      /"sms": \{[\s\S]*?"max_frequency": "30s"[\s\S]*?"otp_length": 6[\s\S]*?"otp_expiry": 300/,
    );
    expect(config).toMatch(/"email": \{[\s\S]*?"otp_length": 6[\s\S]*?"otp_expiry": 300/);
  });
});

describe("the code a person types", () => {
  it("must be exactly 6 digits, spaces and dashes ignored", () => {
    expect(isValidCodeShape("123456")).toBe(true);
    expect(isValidCodeShape("123 456")).toBe(true);
    expect(isValidCodeShape("123-456")).toBe(true);
    expect(isValidCodeShape(" 123456 ")).toBe(true);
    for (const bad of ["12345", "1234567", "12345a", "", "abcdef", "12 34 5"])
      expect(isValidCodeShape(bad), bad).toBe(false);
    expect(cleanCode("123 456")).toBe("123456");
  });
});

describe("sessions", () => {
  it("last 30 days for customers and creators and 12 hours for staff", () => {
    expect(sessionLifetimeSeconds(["customer"])).toBe(30 * 24 * 3600);
    expect(sessionLifetimeSeconds(["customer", "creator"])).toBe(30 * 24 * 3600);
    expect(sessionLifetimeSeconds(["customer", "admin"])).toBe(12 * 3600);
    expect(sessionLifetimeSeconds(["customer", "moderator"])).toBe(12 * 3600);
    expect(sessionLifetimeSeconds(["verifier"])).toBe(12 * 3600);
    expect(isStaff(["customer", "creator"])).toBe(false);
    expect(isStaff(["admin"])).toBe(true);
  });

  it("end at the right moment", () => {
    const start = Date.UTC(2026, 11, 20, 8, 0, 0);
    const hour = 3600_000;
    expect(isSessionExpired(start, start + 11 * hour, ["admin"])).toBe(false);
    expect(isSessionExpired(start, start + 12 * hour, ["admin"])).toBe(true);
    expect(isSessionExpired(start, start + 29 * 24 * hour, ["customer"])).toBe(false);
    expect(isSessionExpired(start, start + 30 * 24 * hour, ["customer"])).toBe(true);
  });

  it("need a fresh code within 5 minutes for a sensitive action", () => {
    const now = Date.UTC(2026, 11, 20, 8, 0, 0);
    expect(isFreshSignIn(now - 4 * 60_000, now)).toBe(true);
    expect(isFreshSignIn(now - 5 * 60_000, now)).toBe(true);
    expect(isFreshSignIn(now - 5 * 60_000 - 1, now)).toBe(false);
    expect(isFreshSignIn(now - 3600_000, now)).toBe(false);
  });
});

describe("rate-limit bucket names", () => {
  it("are separate for sending, tries and addresses", () => {
    const names = [buckets.send("+919876543210"), buckets.tries("+919876543210"), buckets.ip("abc")];
    expect(new Set(names).size).toBe(3);
    expect(buckets.send("a@b.example")).toBe("otp:send:a@b.example");
  });
});

describe("code validity", () => {
  it("is 5 minutes from the moment it was sent", async () => {
    const { isCodeStillValid } = await import("@/lib/otp/rules");
    const sent = Date.UTC(2026, 11, 21, 6, 0, 0);
    expect(isCodeStillValid(sent, sent + 4 * 60_000)).toBe(true);
    expect(isCodeStillValid(sent, sent + 5 * 60_000)).toBe(true);
    expect(isCodeStillValid(sent, sent + 5 * 60_000 + 1)).toBe(false);
  });
});

describe("session cookie lifetime", () => {
  it("overrides the library's 400 days and keeps removals as removals", async () => {
    const { effectiveCookieMaxAge } = await import("@/lib/supabase/cookie-options");
    const now = 1_800_000_000;
    const longest = 400 * 86_400;
    // sign-in: the caller says how long
    expect(effectiveCookieMaxAge({ requested: longest, explicit: 12 * 3600, nowSeconds: now })).toBe(
      12 * 3600,
    );
    // later refreshes: until the recorded end of the session
    expect(
      effectiveCookieMaxAge({ requested: longest, untilCookie: String(now + 5000), nowSeconds: now }),
    ).toBe(5000);
    // no end time known: never more than 30 days
    expect(effectiveCookieMaxAge({ requested: longest, nowSeconds: now })).toBe(30 * 86_400);
    // an end time in the past is ignored
    expect(effectiveCookieMaxAge({ requested: longest, untilCookie: String(now - 1), nowSeconds: now })).toBe(
      30 * 86_400,
    );
    // removing a cookie stays a removal
    expect(effectiveCookieMaxAge({ requested: 0, explicit: 12 * 3600, nowSeconds: now })).toBe(0);
  });
});
