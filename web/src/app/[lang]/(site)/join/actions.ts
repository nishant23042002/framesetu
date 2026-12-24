"use server";

import { getCurrentUser } from "@/lib/auth/user";
import { applicationSchema, toRow } from "@/lib/creators/application";
import { otpLimitsOn } from "@/lib/otp/limits";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

export type ApplyResult = { ok: true } | { ok: false; error: string };

/**
 * Sends (or re-sends) the Join as a Creator application. The person must be signed in: their mobile code has
 * already proved the number. The database rules do the real checking (one open application per person, no
 * decision fields, own rows only); the schema here gives clear messages first.
 */
export async function submitApplicationAction(input: unknown): Promise<ApplyResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please sign in first, then send your application." };

  const parsed = applicationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Some answers are missing." };
  }

  if (otpLimitsOn) {
    const { data } = await createAdminSupabase().rpc("check_rate_limit", {
      p_bucket: `apply:${user.id}`,
      p_max: 6,
      p_window: "1 day",
    });
    if (data !== true) return { ok: false, error: "You have sent too many applications today. Please try again tomorrow." };
  }

  const supabase = await createServerSupabase();
  const row = { ...toRow(parsed.data), rights_declared_at: new Date().toISOString() };

  const { data: open } = await supabase
    .from("creator_applications")
    .select("id, status")
    .eq("user_id", user.id)
    .in("status", ["submitted", "changes_requested"])
    .maybeSingle();

  if (open?.status === "submitted") {
    return { ok: false, error: "Your application is already with the FrameSetu team." };
  }

  const { error } = open
    ? await supabase
        .from("creator_applications")
        .update({ ...row, status: "submitted" })
        .eq("id", open.id)
    : await supabase.from("creator_applications").insert({ ...row, user_id: user.id });

  if (error) {
    if (error.code === "23505") return { ok: false, error: "Your application is already with the FrameSetu team." };
    return { ok: false, error: "We could not send your application. Please try again." };
  }
  return { ok: true };
}
