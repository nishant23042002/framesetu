"use server";

import { revalidatePath } from "next/cache";
import { isDevLike } from "@/config/env";
import { isLocale } from "@/i18n/config";
import { cleanName, firstNameOf } from "@/lib/auth/person";
import { normalizePhone } from "@/lib/auth/phone";
import { getCurrentUser } from "@/lib/auth/user";
import { createServerSupabase } from "@/lib/supabase/server";

/** A person's own name, language and contact number. The database allows nothing else to change from a browser. */
export type ProfileResult = { ok: true; firstName: string } | { ok: false; field: "name" | "phone" | "form" };

export async function saveNameAction(name: string): Promise<ProfileResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, field: "form" };
  const fullName = cleanName(String(name));
  if (!fullName) return { ok: false, field: "name" };
  const db = await createServerSupabase();
  const { error } = await db.from("profiles").update({ full_name: fullName }).eq("id", user.id);
  if (error) return { ok: false, field: "form" };
  revalidatePath("/account");
  return { ok: true, firstName: firstNameOf(fullName) };
}

export async function saveProfileDetailsAction(formData: FormData): Promise<ProfileResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, field: "form" };

  const fullName = cleanName(String(formData.get("fullName") ?? ""));
  if (!fullName) return { ok: false, field: "name" };
  const language = String(formData.get("language") ?? "en");
  const locale = isLocale(language) || language === "mr" || language === "hi" ? language : "en";

  const rawPhone = String(formData.get("contactPhone") ?? "").trim();
  const phone = rawPhone === "" ? null : normalizePhone(rawPhone, { allowDemo: isDevLike });
  if (phone && !phone.ok) return { ok: false, field: "phone" };

  const db = await createServerSupabase();
  const { error } = await db
    .from("profiles")
    .update({
      full_name: fullName,
      locale,
      // Only offered to people whose account has no verified mobile number of its own.
      ...(formData.has("contactPhone") ? { contact_phone_e164: phone?.ok ? phone.e164 : null } : {}),
    })
    .eq("id", user.id);
  if (error) return { ok: false, field: "form" };
  revalidatePath("/account");
  return { ok: true, firstName: firstNameOf(fullName) };
}
