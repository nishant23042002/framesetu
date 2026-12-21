import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isCodeStillValid } from "./rules";

/**
 * When the latest sign-in code went out to a number or email (public.otp_issues). The app refuses a
 * code older than 5 minutes even if Supabase would still accept it: the local Supabase stack keeps SMS
 * codes for 100 minutes and a hosted project has the setting in its dashboard.
 */
export async function recordOtpIssue(target: string): Promise<void> {
  const { error } = await createAdminSupabase()
    .from("otp_issues")
    .upsert({ target, issued_at: new Date().toISOString() });
  if (error) throw new Error(`Could not record the code time: ${error.message}`);
}

/** False when no code was sent, or the latest one is older than 5 minutes. */
export async function hasLiveOtp(target: string): Promise<boolean> {
  const { data } = await createAdminSupabase()
    .from("otp_issues")
    .select("issued_at")
    .eq("target", target)
    .maybeSingle();
  return data ? isCodeStillValid(Date.parse(data.issued_at), Date.now()) : false;
}
