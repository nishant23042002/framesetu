"use server";

import { field, isUuid, staffAction } from "@/lib/admin/guard";
import { done, refused, type ActionResult } from "@/lib/admin/result";
import { publicSiteChanged } from "@/lib/creators/revalidate";
import { notifyUser } from "@/lib/notifications";
import { createAdminSupabase } from "@/lib/supabase/admin";

const REASONS = ["Not clear enough", "Not your own work", "People did not agree to be shown", "Not suitable", "Duplicate", "Other"];
const HERE = "/admin/photos";

/**
 * A moderator approves or rejects photos, with their own session so the audit log names them; the database tells the
 * creator. One form drives it: a button on a photo acts on that photo, the bar at the top on the ticked ones.
 */
export async function photosAction(data: FormData): Promise<ActionResult> {
  if (data.has("delete")) return deletePhoto(field(data, "delete", 40));

  const who = await staffAction(["admin", "moderator"], HERE);
  if (who.stop) return who.stop;
  const bulk = field(data, "bulk", 10);
  const one = field(data, "approve", 40) || field(data, "reject", 40);
  const decision = bulk || (data.has("approve") ? "approve" : data.has("reject") ? "reject" : "");
  const ids = (bulk ? data.getAll("ids").map(String) : [one]).filter(isUuid).slice(0, 60);
  if (!decision || ids.length === 0) return refused(bulk ? "Tick the photos first." : "Choose a photo.");

  let worked = 0;
  for (const id of ids) {
    let change: { moderation_status: "approved" | "rejected"; reject_reason: string | null };
    if (decision === "approve") change = { moderation_status: "approved", reject_reason: null };
    else {
      const reason = field(data, bulk ? "bulk_reason" : `reason_${id}`, 60);
      if (!REASONS.includes(reason)) return refused("Choose a reason to reject.");
      change = { moderation_status: "rejected", reject_reason: reason };
    }
    const { data: changed, error } = await who.db.from("portfolio_items").update(change).eq("id", id).neq("moderation_status", change.moderation_status).select("id");
    if (!error && changed?.length) worked += 1;
  }
  if (worked === 0) return refused(decision === "approve" ? "The photo needs a description before it can be approved." : "That did not work.");
  publicSiteChanged();
  const word = decision === "approve" ? "approved" : "rejected";
  const missed = ids.length - worked;
  return done(ids.length === 1 ? `Done: ${word}.` : `Done: ${worked} ${word}.${missed ? ` ${missed} could not be changed (a description may be missing).` : ""}`);
}

/** Removes a photo and its files for good. Admin only, with a fresh code. */
async function deletePhoto(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return refused("Choose a photo.");
  const who = await staffAction("admin", HERE, { sensitive: true });
  if (who.stop) return who.stop;
  const { data: item } = await who.db.from("portfolio_items").select("original_path, variants, before_path, after_path").eq("id", id).maybeSingle();
  if (!item) return refused("That photo is not there any more.");
  const { error } = await who.db.from("portfolio_items").delete().eq("id", id);
  if (error) return refused("It could not be deleted. Please try again.");

  const storage = createAdminSupabase().storage;
  if (item.original_path) await storage.from("portfolio-originals").remove([item.original_path]);
  const paths = [...Object.values((item.variants ?? {}) as Record<string, string>), item.before_path, item.after_path].filter(
    (p): p is string => typeof p === "string" && p.length > 0,
  );
  if (paths.length) await storage.from("portfolio-public").remove(paths);
  publicSiteChanged();
  return done("Photo deleted.");
}

/** A business logo shows on the website only after an admin has looked at it. */
export async function logoAction(data: FormData): Promise<ActionResult> {
  const approve = field(data, "approve_logo", 40);
  const id = approve || field(data, "reject_logo", 40);
  if (!isUuid(id)) return refused("Choose a logo.");
  const reason = field(data, `reason_${id}`, 200);
  if (!approve && reason.length < 3) return refused("Say why the logo is not suitable. The creator reads it.");
  const who = await staffAction("admin", HERE);
  if (who.stop) return who.stop;

  const { data: creator } = await who.db.from("creators").select("user_id, logo_path").eq("id", id).maybeSingle();
  if (!creator?.logo_path) return refused("That logo is not there any more.");
  const { error } = await who.db
    .from("creators")
    .update(approve ? { logo_reviewed_at: new Date().toISOString() } : { logo_path: null })
    .eq("id", id);
  if (error) return refused("That did not work. Please try again.");
  if (!approve) await createAdminSupabase().storage.from("portfolio-public").remove([creator.logo_path]);
  await notifyUser(creator.user_id, approve ? "logo_approved" : "logo_rejected", approve ? {} : { note: reason });
  publicSiteChanged();
  return done(approve ? "Done: approved." : "Done: rejected.");
}
