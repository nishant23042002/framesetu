"use server";

import { z } from "zod";
import { isDevLike } from "@/config/env";
import { defaultLocale, isLocale, localizedPath } from "@/i18n/config";
import { maskEmail, maskPhone, normalizePhone } from "@/lib/auth/phone";
import { safeNextPath } from "@/lib/auth/next-path";
import { endSession, startSession } from "@/lib/auth/session";
import { availableChannels } from "@/lib/otp/channels";
import { checkOtp, sendOtp } from "@/lib/otp/flow";
import { OTP_RULES, cleanCode, isValidCodeShape } from "@/lib/otp/rules";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { requireSupabaseEnv } from "@/config/env";
import { signedInInfo } from "@/lib/auth/signed-in-info";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getCurrentUser } from "@/lib/auth/user";
import { createServerSupabase } from "@/lib/supabase/server";
import { destinationAfterSignIn, readPortal } from "@/lib/auth/role-home";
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
  // Text-message codes when a company is connected: the mobile number is asked and the email is optional. Until
  // then (the real site today) the code goes to the email, which is then needed, and the mobile number is optional:
  // it is kept as a contact number and never marked as verified.
  const channels = availableChannels();
  const channel: SignInChannel = channels.phone ? "phone" : "email";

  const rawPhone = String(formData.get("phone") ?? "").trim();
  const phoneResult = normalizePhone(rawPhone, { allowDemo: isDevLike });
  if (!phoneResult.ok && (channel === "phone" || rawPhone !== "")) {
    return fail({ ...prev, channel }, phoneResult.reason === "empty" ? "phoneEmpty" : "phoneInvalid", { step: "ask" });
  }
  const rawEmail = String(formData.get("email") ?? "").trim();
  const emailResult = rawEmail === "" ? null : emailSchema.safeParse(rawEmail);
  if (emailResult && !emailResult.success) return fail({ ...prev, channel }, "emailInvalid", { step: "ask" });
  const givenEmail = emailResult?.success ? emailResult.data : "";
  if (channel === "email" && givenEmail === "") return fail({ ...prev, channel }, "emailInvalid", { step: "ask" });

  const phone = phoneResult.ok ? phoneResult.e164 : "";
  const target = channel === "phone" ? phone : givenEmail;
  const masked = channel === "phone" ? maskPhone(phone) : maskEmail(givenEmail);

  // A hidden field real people never fill in: a form-filling bot does.
  if (String(formData.get("company") ?? "") !== "") return fail(prev, "generic");

  const sent = await sendOtp(channel, target, { createUser: true });
  if (sent !== "ok") return fail({ ...prev, channel }, sent, { step: "ask" });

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
    phone: phone.replace(/^\+91/, ""),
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

  const checked = await checkOtp(channel, target, token);
  if (!checked.ok) return fail({ ...prev, step: "code", channel, target }, checked.error);
  const data = { session: checked.session, user: checked.user };

  // Who is this person? The roles decide how long the session lasts (customer 30 days, staff 12 hours).
  const { url, anonKey } = requireSupabaseEnv();
  const asUser = createClient<Database>(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${data.session.access_token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const portal = readPortal(formData.get("portal"));
  const { data: roleRows } = await asUser.from("user_roles").select("role").eq("user_id", data.user.id);
  const roles = (roleRows ?? []).map((r) => r.role);

  // Each door admits only its own people. This is checked before any session is written, so the wrong door
  // never leaves a signed-in browser behind. The team has one dedicated door; everyone else uses the website's.
  const here = { ...prev, step: "code" as const, channel, target };
  if (portal === "public" && isStaff(roles)) return fail(here, "useStaffPortal");
  if (portal === "staff" && !isStaff(roles)) return fail(here, "notStaff");

  const started = await startSession(
    { access_token: data.session.access_token, refresh_token: data.session.refresh_token },
    roles,
  );
  if (started.error) return fail({ ...prev, step: "code", channel, target }, "generic");

  // Signed in by email: keep the number they typed as a way to reach them. It stays unverified.
  const typed = channel === "email" ? normalizePhone(String(formData.get("phone") ?? ""), { allowDemo: isDevLike }) : null;
  if (typed?.ok) await asUser.from("profiles").update({ contact_phone_e164: typed.e164 }).eq("id", data.user.id);

  // The session cookies are set. The modal shows the welcome and a Continue button, which opens the page the
  // person was heading for with a fresh request, so the page sees the new session.
  const locale = readLocale(formData);
  const requested = safeNextPath(String(formData.get("next") ?? ""), "/");
  if (isStaff(roles)) {
    // Every team sign-in is written to the audit log (who and when; never the code or the number).
    await createAdminSupabase().from("audit_log").insert({ actor_id: data.user.id, action: "staff sign-in", target_type: "session", after: { roles, portal } });
  }
  const info = await signedInInfo(asUser, {
    id: data.user.id,
    roles,
    createdAt: data.user.created_at,
    phone: channel === "phone" ? target : null,
    email: channel === "email" ? target : null,
    verified: channel,
  });
  return {
    ...prev,
    step: "done",
    channel,
    target,
    maskedTarget: channel === "phone" ? maskPhone(target) : maskEmail(target),
    error: null,
    signedIn: {
      ...info,
      // What the enquiry form can fill in: the proven contact, plus whatever else was typed on the way in.
      phone: channel === "phone" ? target.replace(/^\+91/, "") : onlyDigits10(String(formData.get("phone") ?? "")),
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

/** Who is signed in right now (for the header and the welcome view), or null. Contact details are masked in "who". */
export async function currentUserAction(): Promise<SignedInInfo | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return signedInInfo(await createServerSupabase(), {
    id: user.id,
    roles: user.roles,
    createdAt: user.createdAt,
    phone: user.phone,
    email: user.email,
    verified: user.phoneVerified ? "phone" : user.emailVerified ? "email" : null,
  });
}
