/**
 * Sign-in code rules (docs/BLUEPRINT-TECHNICAL.md section 2.1). The same numbers are the defaults in
 * the database (app_settings, otp.*) and in supabase/config.jsonc; tests/unit/otp-rules.test.ts keeps
 * the three in step.
 *
 *   6 digits, valid 5 minutes, 5 wrong tries then a new code is needed, resend after 30 seconds,
 *   at most 5 codes an hour per number.
 */
export const OTP_RULES = {
  length: 6,
  validMinutes: 5,
  maxWrongTries: 5,
  resendSeconds: 30,
  maxCodesPerHour: 5,
  /** Most codes one network address can ask for in an hour (the bot and flood guard in front of the number limit). */
  maxCodesPerHourPerIp: 20,
} as const;

/** Sessions (docs/BLUEPRINT-TECHNICAL.md section 2.1). */
export const SESSION_RULES = {
  /** Customers and creators stay signed in on a device this long. */
  customerDays: 30,
  /** Admins, moderators and verifiers: 12 hours. */
  staffHours: 12,
  /** A sensitive staff action needs a code entered this recently. */
  freshOtpMinutes: 5,
} as const;

/** Roles that get the short session and the fresh-code rule. */
export const STAFF_ROLES = ["admin", "moderator", "verifier"] as const;

export type Role = "customer" | "creator" | "moderator" | "verifier" | "admin";

export function isStaff(roles: readonly string[]): boolean {
  return roles.some((r) => (STAFF_ROLES as readonly string[]).includes(r));
}

/** How long a sign-in lasts, in seconds, for a person with these roles. */
export function sessionLifetimeSeconds(roles: readonly string[]): number {
  return isStaff(roles) ? SESSION_RULES.staffHours * 3600 : SESSION_RULES.customerDays * 86_400;
}

/** The code the person types: exactly `length` digits, spaces and dashes allowed in between. */
export function cleanCode(input: string): string {
  return input.replace(/[\s-]/g, "");
}

export function isValidCodeShape(input: string): boolean {
  return new RegExp(`^\\d{${OTP_RULES.length}}$`).test(cleanCode(input));
}

/** Names of the rate-limit buckets (public.check_rate_limit). One place so the hook and the actions agree. */
export const buckets = {
  /** Codes sent to one number or email in the last hour. */
  send: (target: string) => `otp:send:${target}`,
  /** Tries on the current code. Cleared whenever a new code is sent. */
  tries: (target: string) => `otp:tries:${target}`,
  /** Codes asked for from one network address. */
  ip: (ipHash: string) => `otp:ip:${ipHash}`,
} as const;

/** Is a session still allowed? `startedAtMs` is when the person last signed in with a code. */
export function isSessionExpired(startedAtMs: number, nowMs: number, roles: readonly string[]): boolean {
  return nowMs - startedAtMs >= sessionLifetimeSeconds(roles) * 1000;
}

/** Is a code still inside its 5 minutes? `issuedAtMs` is when it was sent. */
export function isCodeStillValid(issuedAtMs: number, nowMs: number): boolean {
  return nowMs - issuedAtMs <= OTP_RULES.validMinutes * 60_000;
}

/** Was the last code entered recently enough for a sensitive action? */
export function isFreshSignIn(
  lastSignInAtMs: number,
  nowMs: number,
  maxMinutes: number = SESSION_RULES.freshOtpMinutes,
): boolean {
  return nowMs - lastSignInAtMs <= maxMinutes * 60_000;
}
