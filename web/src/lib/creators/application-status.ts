import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { creatorStatus, type CreatorStatus } from "@/lib/auth/role-home";

/**
 * Where a person is on the way to being a creator, from their roles and their latest application. Read through
 * the person's own session, so the database rules only ever show them their own application. Approved applications
 * need no look-up: the creator role is the proof.
 */
export async function creatorStatusFor(
  db: SupabaseClient<Database>,
  userId: string,
  roles: readonly string[],
): Promise<CreatorStatus> {
  if (roles.includes("creator")) return "creator";
  const { data } = await db
    .from("creator_applications")
    .select("status")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return creatorStatus(roles, data?.status ?? null);
}
