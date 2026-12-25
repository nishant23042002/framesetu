"use server";

import { field, staffAction } from "@/lib/admin/guard";
import { done, refused, type ActionResult } from "@/lib/admin/result";
import { EDITABLE_SETTINGS } from "@/lib/admin/settings";
import { publicSiteChanged } from "@/lib/creators/revalidate";

const HERE = "/admin/settings";

/** Changes one setting. Only the listed ones can be changed here; "environment" never can (the database refuses). */
export async function saveSettingAction(data: FormData): Promise<ActionResult> {
  const key = field(data, "key", 80);
  const setting = EDITABLE_SETTINGS.find((s) => s.key === key);
  if (!setting) return refused("That setting cannot be changed here.");
  const text = field(data, "value", 100);

  let value: number | boolean | number[];
  if (setting.kind === "flag") value = data.has("value");
  else if (setting.kind === "hours") {
    const list = text.split(",").map((x) => Number(x.trim()));
    if (list.length === 0 || list.length > 5 || list.some((n) => !Number.isInteger(n) || n < 1 || n > 720)) return refused("Write hours separated by commas, like 12, 24.");
    value = list.sort((a, b) => a - b);
  } else {
    value = Number(text);
    if (!Number.isInteger(value) || value < setting.min! || value > setting.max!) return refused(`Enter a whole number from ${setting.min} to ${setting.max}.`);
  }

  const who = await staffAction("admin", HERE, { sensitive: true });
  if (who.stop) return who.stop;
  const { data: changed, error } = await who.db.from("app_settings").update({ value }).eq("key", key).select("key");
  if (error || !changed?.length) return refused("It could not be saved.");
  publicSiteChanged();
  return done("Saved.");
}

/** Adds a new version of a wording people agree to. Old versions stay, because records point to them. */
export async function addConsentTextAction(data: FormData): Promise<ActionResult> {
  const kind = field(data, "consent_kind", 40);
  const version = field(data, "version", 40);
  const en = field(data, "text_en", 4000);
  const mr = field(data, "text_mr", 4000);
  if (!["enquiry_sharing", "creator_rights", "whatsapp_contact"].includes(kind)) return refused("Choose which wording this is.");
  if (!/^[A-Za-z0-9._-]{2,40}$/.test(version)) return refused("Give a version name, like creator-rights-v2.");
  if (en.length < 20) return refused("Write the English wording.");
  const who = await staffAction("admin", HERE, { sensitive: true });
  if (who.stop) return who.stop;
  const { error } = await who.db.from("consent_texts").insert({ kind, version, text: mr ? { en, mr } : { en } });
  if (error) return refused(error.code === "23505" ? "That version name is already used." : "It could not be saved.");
  return done("Version added.");
}
