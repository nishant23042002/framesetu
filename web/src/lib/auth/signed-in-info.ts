import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SignedInInfo } from "@/app/[lang]/(site)/sign-in/state";
import { maskEmail, maskPhone } from "@/lib/auth/phone";
import { roleHome } from "@/lib/auth/role-home";
import { creatorStatusFor } from "@/lib/creators/application-status";
import { unreadCount } from "@/lib/notifications";
import type { Database } from "@/lib/supabase/database.types";

/** An account this young is greeted with "welcome", not "welcome back". */
const NEW_FOR_MS = 15 * 60_000;

/**
 * What the browser is told about the signed-in person, built in one place for the header, the welcome view and the
 * sign-in action. `db` must act as that person, so the database rules apply.
 */
export async function signedInInfo(
  db: SupabaseClient<Database>,
  who: { id: string; roles: string[]; createdAt: string; phone: string | null; email: string | null; verified: "phone" | "email" | null },
): Promise<SignedInInfo> {
  const [{ data: profile }, creator, unread] = await Promise.all([
    db.from("profiles").select("full_name, is_demo").eq("id", who.id).maybeSingle(),
    creatorStatusFor(db, who.id, who.roles),
    unreadCount(db, who.id),
  ]);
  const name = profile?.full_name?.trim() || null;
  const masked = who.phone ? maskPhone(who.phone) : who.email ? maskEmail(who.email) : "";
  return {
    who: name ?? masked,
    name,
    firstTime: Date.now() - Date.parse(who.createdAt) < NEW_FOR_MS,
    verified: who.verified,
    unread,
    roles: who.roles,
    home: roleHome(who.roles),
    creator,
    isDemo: Boolean(profile?.is_demo),
    phone: who.phone ? who.phone.replace(/^\+91/, "") : "",
    email: who.email ?? "",
  };
}
