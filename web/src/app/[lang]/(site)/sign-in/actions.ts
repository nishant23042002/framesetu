"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { isDevLike } from "@/config/env";
import { defaultLocale, isLocale, localizedPath } from "@/i18n/config";
import { maskEmail, maskPhone, normalizePhone } from "@/lib/auth/phone";
import { safeNextPath } from "@/lib/auth/next-path";
import { endSession, startSession } from "@/lib/auth/session";
import { availableChannels } from "@/lib/otp/channels";
import { otpLimitsOn } from "@/lib/otp/limits";
import { hasLiveOtp, recordOtpIssue } from "@/lib/otp/issues";
import { OTP_RULES, buckets, cleanCode, isValidCodeShape } from "@/lib/otp/rules";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createAnonSupabase } from "@/lib/supabase/anon";
import { requireSupabaseEnv } from "@/config/env";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getCurrentUser } from "@/lib/auth/user";
import { creatorStatusFor } from "@/lib/creators/application-status";
import { createServerSupabase } from "@/lib/supabase/server";
import { destinationAfterSignIn, readPortal, roleHome } from "@/lib/auth/role-home";
import { isStaff } from "@/lib/otp/rules";
import {
  initialSignInState,
  type SignInChannel,
  type SignInErrorCode,
  type SignInState,
  type SignedInInfo,
} from "./state";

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
  if (!otpLimitsOn) return true;
  const { data, error } = await createAdminSupabase().rpc("check_rate_limit", {
    p_bucket: bucket,
    p_max: max,
    p_window: `${windowSeconds} seconds`,
  });
  // If the limiter itself is down, refuse rather than let a flood through.
  return !error && data === true;
}

function fail(prev: SignInState, error: SignInErrorCode, extra: Partial<SignInState> = {}): SignInState {
  return { ...prev, ...extra, error, tick: prev.tick + 1 };
}

/** The page puts its language in a hidden field (a Server Action cannot read it from the address itself). */
function readLocale(formData: FormData) {
  const value = String(formData.get("lang") ?? "");
  return isLocale(value) ? value : defaultLocale;
}

const onlyDigits10 = (v: string) => {
  const d = v.replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
};
const optionalEmail = (v: string) => {
  const r = emailSchema.safeParse(v);
  return r.success ? r.data : "";
};

function readChannel(value: FormDataEntryValue | null): SignInChannel {
  return value === "email" ? "email" : "phone";
}

async function sendCode(prev: SignInState, formData: FormData): Promise<SignInState> {
  // One form: a mobile number (always asked) and an email (optional). The code goes to the mobile number by
  // text message; while no text-message company is connected (the real site today) it goes to the email
  // instead, and then the email is needed.
  const channels = availableChannels();
  const channel: SignInChannel = channels.phone ? "phone" : "email";

  const phoneResult = normalizePhone(String(formData.get("phone") ?? ""), { allowDemo: isDevLike });
  if (!phoneResult.ok) {
    return fail({ ...prev, channel }, phoneResult.reason === "empty" ? "phoneEmpty" : "phoneInvalid", {
      step: "ask",
    });
  }
  const rawEmail = String(formData.get("email") ?? "").trim();
  const emailResult = rawEmail === "" ? null : emailSchema.safeParse(rawEmail);
  if (emailResult && !emailResult.success) return fail({ ...prev, channel }, "emailInvalid", { step: "ask" });
  const givenEmail = emailResult?.success ? emailResult.data : "";
  if (channel === "email" && givenEmail === "")
    return fail({ ...prev, channel }, "emailInvalid", { step: "ask" });

  const target = channel === "phone" ? phoneResult.e164 : givenEmail;
  const masked = channel === "phone" ? maskPhone(phoneResult.e164) : maskEmail(givenEmail);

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
    signedIn: null,
    goTo: prev.goTo,
    tick: prev.tick + 1,
    phone: phoneResult.e164.replace(/^\+91/, ""),
    email: givenEmail,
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
  const portal = readPortal(formData.get("portal"));
  const [{ data: roleRows }, { data: profile }] = await Promise.all([
    asUser.from("user_roles").select("role").eq("user_id", data.user.id),
    asUser.from("profiles").select("full_name, is_demo").eq("id", data.user.id).maybeSingle(),
  ]);
  const roles = (roleRows ?? []).map((r) => r.role);

  // Each door admits only its own people. This is checked before any session is written, so the wrong door
  // never leaves a signed-in browser behind. The team has one dedicated door; everyone else uses the website's.
  const here = { ...prev, step: "code" as const, channel, target };
  if (portal === "public" && isStaff(roles)) return fail(here, "useStaffPortal");
  if (portal === "staff" && !isStaff(roles)) return fail(here, "notStaff");

  const creator = await creatorStatusFor(asUser, data.user.id, roles);

  const started = await startSession(
    { access_token: data.session.access_token, refresh_token: data.session.refresh_token },
    roles,
  );
  if (started.error) return fail({ ...prev, step: "code", channel, target }, "generic");

  // The session cookies are set. The modal shows a short "you are in" view and a Continue button, which
  // opens the page the person was heading for with a fresh request, so the page sees the new session.
  const locale = readLocale(formData);
  const requested = safeNextPath(String(formData.get("next") ?? ""), "/");
  if (isStaff(roles)) {
    // Every team sign-in is written to the audit log (who and when; never the code or the number).
    await createAdminSupabase().from("audit_log").insert({ actor_id: data.user.id, action: "staff sign-in", target_type: "session", after: { roles, portal } });
  }
  return {
    ...prev,
    step: "done",
    channel,
    target,
    maskedTarget: channel === "phone" ? maskPhone(target) : maskEmail(target),
    error: null,
    signedIn: {
      who: profile?.full_name ?? (channel === "phone" ? maskPhone(target) : maskEmail(target)),
      roles,
      home: roleHome(roles),
      creator,
      isDemo: Boolean(profile?.is_demo),
      phone:
        channel === "phone" ? target.replace(/^\+91/, "") : onlyDigits10(String(formData.get("phone") ?? "")),
      email: channel === "email" ? target : optionalEmail(String(formData.get("email") ?? "")),
    },
    goTo: localizedPath(locale, destinationAfterSignIn(roles, requested)),
    tick: prev.tick + 1,
  };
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

export async function signOutAction(): Promise<void> {
  await endSession();
}

/** Who is signed in right now (for the modal's "you are signed in" view), or null. Contact details are masked. */
export async function currentUserAction(): Promise<SignedInInfo | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const creator = await creatorStatusFor(await createServerSupabase(), user.id, user.roles);
  return {
    who: user.fullName ?? (user.phone ? maskPhone(user.phone) : user.email ? maskEmail(user.email) : ""),
    roles: user.roles,
    home: roleHome(user.roles),
    creator,
    isDemo: user.isDemo,
    phone: user.phone ? user.phone.replace(/^\+91/, "") : "",
    email: user.email ?? "",
  };
}
