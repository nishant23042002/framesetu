"use server";

import { redirect } from "next/navigation";
import { defaultLocale, isLocale, localizedPath } from "@/i18n/config";
import { requireAnyRole } from "@/lib/auth/guards";
import { createServerSupabase } from "@/lib/supabase/server";

const REASONS = ["Not clear enough", "Not your own work", "People did not agree to be shown", "Not suitable", "Duplicate", "Other"];

/** A moderator approves or rejects one photo, with their own session so the audit log names them. */
export async function decidePhotoAction(formData: FormData): Promise<void> {
  const lang = String(formData.get("lang") ?? "");
  const locale = isLocale(lang) ? lang : defaultLocale;
  const here = localizedPath(locale, "/admin/photos");
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "");

  await requireAnyRole(["admin", "moderator"], here, locale);
  const supabase = await createServerSupabase();

  if (decision === "approve") {
    const { error } = await supabase.from("portfolio_items").update({ moderation_status: "approved", reject_reason: null }).eq("id", id).eq("moderation_status", "pending");
    if (error) redirect(`${here}?error=alt`);
  } else if (decision === "reject" && REASONS.includes(reason)) {
    const { error } = await supabase.from("portfolio_items").update({ moderation_status: "rejected", reject_reason: reason }).eq("id", id).eq("moderation_status", "pending");
    if (error) redirect(`${here}?error=failed`);
  } else {
    redirect(`${here}?error=reason`);
  }
  redirect(`${here}?done=${decision === "approve" ? "approved" : "rejected"}`);
}
