"use server";

import { redirect } from "next/navigation";
import { defaultLocale, isLocale, localizedPath } from "@/i18n/config";
import { requireFresh } from "@/lib/auth/guards";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * An admin approves a creator's page (it goes on the website) or sends it back with a reason. Done with the admin's
 * own session, so the database's status rules apply and the audit log records who decided.
 */
export async function decidePageAction(formData: FormData): Promise<void> {
  const lang = String(formData.get("lang") ?? "");
  const locale = isLocale(lang) ? lang : defaultLocale;
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  const here = localizedPath(locale, "/admin/pages");

  await requireFresh("admin", here, locale);
  const supabase = await createServerSupabase();

  if (decision === "reject" && note.length < 3) redirect(`${here}?error=note`);
  const { error } = await supabase
    .from("creators")
    .update(decision === "approve" ? { status: "approved", status_reason: null } : { status: "rejected", status_reason: note })
    .eq("id", id)
    .eq("status", "pending");
  if (error || !["approve", "reject"].includes(decision)) redirect(`${here}?error=failed`);
  redirect(`${here}?done=${decision === "approve" ? "approved" : "sent back"}`);
}
