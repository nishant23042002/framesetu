import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import type { Session, User } from "@supabase/supabase-js";
import { otpLimitsOn } from "@/lib/otp/limits";
import { hasLiveOtp, recordOtpIssue } from "@/lib/otp/issues";
import { OTP_RULES, buckets } from "@/lib/otp/rules";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createAnonSupabase } from "@/lib/supabase/anon";

/**
 * Sending and checking a sign-in code, with every limit. Used by the two sign-in doors and by the team console's
 * "enter a new code" step, so all three follow exactly the same rules.
 */
export type OtpChannel = "phone" | "email";

/** The visitor's address, hashed, for rate limits. The address itself is never stored. */
export async function ipHash(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

async function withinLimit(bucket: string, max: number, windowSeconds: number): Promise<boolean> {
  if (!otpLimitsOn) return true;
  const { data, error } = await createAdminSupabase().rpc("check_rate_limit", {
    p_bucket: bucket,
    p_max: max,
    p_window: `${windowSeconds} seconds`,
  });
  // If the limiter itself is down, refuse rather than let a flood through.
  return !error && data === true;
}

export async function sendOtp(channel: OtpChannel, target: string, options: { createUser: boolean }): Promise<"ok" | "tooMany" | "sendFailed"> {
  if (!(await withinLimit(buckets.ip(await ipHash()), OTP_RULES.maxCodesPerHourPerIp, 3600))) return "tooMany";

  if (channel === "email") {
    // Email codes are made and sent by Supabase itself, so the per-address limit is checked here.
    if (!(await withinLimit(buckets.send(target), OTP_RULES.maxCodesPerHour, 3600))) return "tooMany";
    await createAdminSupabase().rpc("clear_rate_limit", { p_bucket: buckets.tries(target) });
  }

  const anon = createAnonSupabase();
  const { error } =
    channel === "phone"
      ? await anon.auth.signInWithOtp({ phone: target, options: { channel: "sms", shouldCreateUser: options.createUser } })
      : await anon.auth.signInWithOtp({ email: target, options: { shouldCreateUser: options.createUser } });

  if (error) {
    const tooMany = error.status === 429 || /rate.?limit|too many/i.test(`${error.code ?? ""} ${error.message}`);
    return tooMany ? "tooMany" : "sendFailed";
  }

  // (Phone codes are noted by the Send SMS hook; email codes are made by Supabase itself, so note them here.)
  if (channel === "email") await recordOtpIssue(target);
  return "ok";
}

export type OtpCheck = { ok: true; session: Session; user: User } | { ok: false; error: "tooManyTries" | "codeWrong" };

export async function checkOtp(channel: OtpChannel, target: string, token: string): Promise<OtpCheck> {
  // 5 tries on one code. A new code starts the count again (the hook and the email path clear it).
  if (!(await withinLimit(buckets.tries(target), OTP_RULES.maxWrongTries, 3600))) return { ok: false, error: "tooManyTries" };

  // A code is good for 5 minutes. This also refuses a number or email that was never sent a code.
  if (!(await hasLiveOtp(target))) return { ok: false, error: "codeWrong" };

  const anon = createAnonSupabase();
  const { data, error } =
    channel === "phone"
      ? await anon.auth.verifyOtp({ phone: target, token, type: "sms" })
      : await anon.auth.verifyOtp({ email: target, token, type: "email" });

  if (error || !data.session || !data.user) return { ok: false, error: "codeWrong" };

  await createAdminSupabase().rpc("clear_rate_limit", { p_bucket: buckets.tries(target) });
  return { ok: true, session: data.session, user: data.user };
}
