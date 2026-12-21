"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isDevLike } from "@/config/env";
import { defaultLocale, isLocale, localizedPath } from "@/i18n/config";
import { maskEmail, maskPhone, normalizePhone } from "@/lib/auth/phone";
import { safeNextPath } from "@/lib/auth/next-path";
import { endSession, startSession } from "@/lib/auth/session";
import { availableChannels } from "@/lib/otp/channels";
import { hasLiveOtp, recordOtpIssue } from "@/lib/otp/issues";
import { OTP_RULES, buckets, cleanCode, isValidCodeShape } from "@/lib/otp/rules";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createAnonSupabase } from "@/lib/supabase/anon";
import { requireSupabaseEnv } from "@/config/env";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { initialSignInState, type SignInChannel, type SignInErrorCode, type SignInState } from "./state";

/**
 * One action behind the whole sign-in form. The button that was pressed says what to do ("intent"):
 *   send      ask for a code (also "send a new code")
 *   verify    check the code and sign in
 *   back      go back to the first step
 *   use-email / use-phone   switch the way of signing in
 */
const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

async function ipHash(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

async function withinLimit(bucket: string, max: number, windowSeconds: number): Promise<boolean> {
  const { data, error } = await createAdminSupabase().rpc("check_rate_limit", {
    p_bucket: bucket,
    p_max: max,
    p_window: `${windowSeconds} seconds`,
  });
  // If the limiter itself is down, refuse rather than let a flood through.
  return !error && data === true;
}

function fail(prev: SignInState, error: SignInErrorCode, extra: Partial<SignInState> = {}): SignInState {
  return { ...prev, ...extra, error };
}

/** The page puts its language in a hidden field (a Server Action cannot read it from the address itself). */
function readLocale(formData: FormData) {
  const value = String(formData.get("lang") ?? "");
  return isLocale(value) ? value : defaultLocale;
}

function readChannel(value: FormDataEntryValue | null): SignInChannel {
  return value === "email" ? "email" : "phone";
}

async function sendCode(prev: SignInState, formData: FormData): Promise<SignInState> {
  const channel = readChannel(formData.get("channel"));
  const channels = availableChannels();
  if ((channel === "phone" && !channels.phone) || (channel === "email" && !channels.email)) {
    return fail(prev, "generic", { channel: "email" });
  }

  // "Send a new code" reuses the target from the first step; the first step reads the typed value.
  const typed = String(formData.get(channel === "phone" ? "phone" : "email") ?? "");
  const stored = String(formData.get("target") ?? "");
  const wantsAgain = prev.step === "code" && stored !== "" && typed === "";

  let target: string;
  let masked: string;
  if (channel === "phone") {
    const result = normalizePhone(wantsAgain ? stored : typed, { allowDemo: isDevLike });
    if (!result.ok)
      return fail({ ...prev, channel }, result.reason === "empty" ? "phoneEmpty" : "phoneInvalid", {
        step: "ask",
      });
    target = result.e164;
    masked = maskPhone(result.e164);
  } else {
    const result = emailSchema.safeParse(wantsAgain ? stored : typed);
    if (!result.success) return fail({ ...prev, channel }, "emailInvalid", { step: "ask" });
    target = result.data;
    masked = maskEmail(result.data);
  }

  // A hidden field real people never fill in: a form-filling bot does.
  if (String(formData.get("company") ?? "") !== "") return fail(prev, "generic");

  if (!(await withinLimit(buckets.ip(await ipHash()), OTP_RULES.maxCodesPerHourPerIp, 3600))) {
    return fail({ ...prev, channel }, "tooMany", { step: "ask" });
  }

  const anon = createAnonSupabase();
  if (channel === "email") {
    // Email codes are made and sent by Supabase itself, so the per-address limit is checked here.
    if (!(await withinLimit(buckets.send(target), OTP_RULES.maxCodesPerHour, 3600))) {
      return fail({ ...prev, channel }, "tooMany", { step: "ask" });
    }
    await createAdminSupabase().rpc("clear_rate_limit", { p_bucket: buckets.tries(target) });
  }

  const { error } =
    channel === "phone"
      ? await anon.auth.signInWithOtp({ phone: target, options: { channel: "sms", shouldCreateUser: true } })
      : await anon.auth.signInWithOtp({ email: target, options: { shouldCreateUser: true } });

  if (error) {
    const tooMany =
      error.status === 429 || /rate.?limit|too many/i.test(`${error.code ?? ""} ${error.message}`);
    return fail({ ...prev, channel }, tooMany ? "tooMany" : "sendFailed", { step: "ask" });
  }

  // (Phone codes are noted by the Send SMS hook; email codes are made by Supabase itself, so note them here.)
  if (channel === "email") await recordOtpIssue(target);

  return {
    step: "code",
    channel,
    target,
    maskedTarget: masked,
    resendAt: Date.now() + OTP_RULES.resendSeconds * 1000,
    error: null,
    sentCount: prev.sentCount + 1,
  };
}

async function verifyCode(prev: SignInState, formData: FormData): Promise<SignInState> {
  const channel = readChannel(formData.get("channel"));
  const target = String(formData.get("target") ?? "");
  if (!target) return { ...initialSignInState, error: "generic" };

  const raw = String(formData.get("code") ?? "");
  if (!isValidCodeShape(raw)) return fail({ ...prev, step: "code", channel, target }, "codeInvalid");
  const token = cleanCode(raw);

  // 5 tries on one code. A new code starts the count again (the hook and the email path clear it).
  if (!(await withinLimit(buckets.tries(target), OTP_RULES.maxWrongTries, 3600))) {
    return fail({ ...prev, step: "code", channel, target }, "tooManyTries");
  }

  // A code is good for 5 minutes. This also refuses a number or email that was never sent a code.
  if (!(await hasLiveOtp(target))) return fail({ ...prev, step: "code", channel, target }, "codeWrong");

  const anon = createAnonSupabase();
  const { data, error } =
    channel === "phone"
      ? await anon.auth.verifyOtp({ phone: target, token, type: "sms" })
      : await anon.auth.verifyOtp({ email: target, token, type: "email" });

  if (error || !data.session || !data.user) {
    return fail({ ...prev, step: "code", channel, target }, "codeWrong");
  }

  await createAdminSupabase().rpc("clear_rate_limit", { p_bucket: buckets.tries(target) });

  // Who is this person? The roles decide how long the session lasts (customer 30 days, staff 12 hours).
  const { url, anonKey } = requireSupabaseEnv();
  const asUser = createClient<Database>(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${data.session.access_token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: roleRows } = await asUser.from("user_roles").select("role").eq("user_id", data.user.id);
  const roles = (roleRows ?? []).map((r) => r.role);

  const started = await startSession(
    { access_token: data.session.access_token, refresh_token: data.session.refresh_token },
    roles,
  );
  if (started.error) return fail({ ...prev, step: "code", channel, target }, "generic");

  const locale = readLocale(formData);
  redirect(localizedPath(locale, safeNextPath(String(formData.get("next") ?? ""), "/sign-in")));
}

export async function signInAction(prev: SignInState, formData: FormData): Promise<SignInState> {
  const intent = String(formData.get("intent") ?? "send");
  switch (intent) {
    case "verify":
      return verifyCode(prev, formData);
    case "back":
      return { ...initialSignInState, channel: prev.channel };
    case "use-email":
      return { ...initialSignInState, channel: "email" };
    case "use-phone":
      return { ...initialSignInState, channel: "phone" };
    default:
      return sendCode(prev, formData);
  }
}

export async function signOutAction(formData: FormData): Promise<void> {
  await endSession();
  redirect(localizedPath(readLocale(formData), "/sign-in"));
}
