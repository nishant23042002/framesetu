"use server";

import { maskEmail, maskPhone } from "@/lib/auth/phone";
import { startSession } from "@/lib/auth/session";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/user";
import { availableChannels } from "@/lib/otp/channels";
import { checkOtp, sendOtp, type OtpChannel } from "@/lib/otp/flow";
import { cleanCode, isValidCodeShape } from "@/lib/otp/rules";
import { createAdminSupabase } from "@/lib/supabase/admin";

/**
 * "Enter a new code" for the team, without leaving the page. The code only ever goes to the signed-in person's own
 * number or email; nothing from the browser chooses where it goes.
 */
function ownTarget(user: CurrentUser): { channel: OtpChannel; target: string; masked: string } | null {
  if (availableChannels().phone && user.phone && user.phoneVerified) return { channel: "phone", target: user.phone, masked: maskPhone(user.phone) };
  if (user.email) return { channel: "email", target: user.email, masked: maskEmail(user.email) };
  return null;
}

export type ReauthSent = { ok: true; masked: string; channel: OtpChannel } | { ok: false; error: string };

export async function sendReauthCodeAction(): Promise<ReauthSent> {
  const user = await getCurrentUser();
  if (!user?.isStaff) return { ok: false, error: "Please sign in again." };
  const to = ownTarget(user);
  if (!to) return { ok: false, error: "This account has no number or email a code can go to." };
  const sent = await sendOtp(to.channel, to.target, { createUser: false });
  if (sent === "tooMany") return { ok: false, error: "Too many codes were asked for. Please try again in an hour." };
  if (sent !== "ok") return { ok: false, error: "We could not send the code. Wait a minute and try again." };
  return { ok: true, masked: to.masked, channel: to.channel };
}

export async function confirmReauthAction(code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user?.isStaff) return { ok: false, error: "Please sign in again." };
  const to = ownTarget(user);
  if (!to || !isValidCodeShape(code)) return { ok: false, error: "Enter the 6-digit code." };

  const checked = await checkOtp(to.channel, to.target, cleanCode(code));
  if (!checked.ok) {
    return { ok: false, error: checked.error === "tooManyTries" ? "Too many wrong tries. Ask for a new code." : "That code is not right, or it has expired." };
  }
  // The code must belong to the person already signed in: a step-up never switches accounts.
  if (checked.user.id !== user.id) return { ok: false, error: "That code belongs to another account." };

  const started = await startSession(
    { access_token: checked.session.access_token, refresh_token: checked.session.refresh_token },
    user.roles,
  );
  if (started.error) return { ok: false, error: "We could not confirm the code. Please try again." };
  await createAdminSupabase().from("audit_log").insert({ actor_id: user.id, action: "staff re-verified", target_type: "session" });
  return { ok: true };
}
