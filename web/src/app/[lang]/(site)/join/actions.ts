"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/user";
import { submissionSchema, toRow } from "@/lib/creators/application";
import { otpLimitsOn } from "@/lib/otp/limits";
import { isStaff } from "@/lib/otp/rules";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

export type ApplyResult = { ok: true } | { ok: false; error: string };

/**
 * Sends (or re-sends) the Join as a Creator application. The person must be signed in: their code has already
 * proved the number or the email. The database rules do the real checking (one open application per person, no
 * decision fields, own rows only, the revision count); the schema here gives clear messages first.
 */
export async function submitApplicationAction(input: unknown): Promise<ApplyResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please sign in first, then send your application." };
  if (isStaff(user.roles)) return { ok: false, error: "Team accounts cannot apply as creators." };
  if (user.roles.includes("creator")) return { ok: false, error: "You are already a creator." };

  const parsed = submissionSchema.safeParse(input);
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
  revalidatePath("/join");
  revalidatePath("/account");
  return { ok: true };
}

/** Take back your own open application. */
export async function withdrawApplicationAction(id: string): Promise<ApplyResult> {
  const user = await getCurrentUser();
  if (!user || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Please sign in again." };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("creator_applications")
    .update({ status: "withdrawn" })
    .eq("id", id)
    .eq("user_id", user.id)
    .in("status", ["submitted", "changes_requested"])
    .select("id");
  if (error || !data?.length) return { ok: false, error: "We could not withdraw it." };
  revalidatePath("/join");
  revalidatePath("/account");
  return { ok: true };
}
