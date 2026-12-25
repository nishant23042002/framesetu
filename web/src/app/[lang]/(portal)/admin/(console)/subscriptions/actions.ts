"use server";

import { SUBSCRIPTION } from "@/config/billing";
import { field, isUuid, staffAction } from "@/lib/admin/guard";
import { done, refused, type ActionResult } from "@/lib/admin/result";
import { publicSiteChanged } from "@/lib/creators/revalidate";
import { createAdminSupabase } from "@/lib/supabase/admin";

const HERE = "/admin/subscriptions";

/**
 * The team records a month that was paid some other way (UPI to the business account, cash). It goes through the
 * same database function as an online payment, so the receipt, the period and the "renew continues from the old end"
 * rule are identical, and the note says who recorded it and why. Needs a fresh sign-in code.
 */
export async function recordManualPaymentAction(data: FormData): Promise<ActionResult> {
  const creatorId = field(data, "id", 40);
  const months = Math.min(12, Math.max(1, Number(data.get("months")) || 1));
  const reference = field(data, "reference", 300);
  if (!isUuid(creatorId)) return refused("Choose a creator.");
  if (reference.length < 3) return refused("Write how the money was received first (for example the UPI reference).");
  const who = await staffAction("admin", HERE, { sensitive: true });
  if (who.stop) return who.stop;

  // Payments are written only by the server's key; the check above decides who may ask.
  const db = createAdminSupabase();
  const { data: creator } = await db.from("creators").select("id, status").eq("id", creatorId).maybeSingle();
  if (!creator || creator.status !== "approved") return refused("Check the creator is approved and try again.");

  const { data: pay, error } = await db
    .from("subscription_payments")
    .insert({
      creator_id: creator.id,
      amount_minor: SUBSCRIPTION.amountMinor * months,
      currency: SUBSCRIPTION.currency,
      months,
      provider: "manual",
      note: `Recorded by ${who.user.fullName ?? who.user.id}: ${reference}`.slice(0, 500),
    })
    .select("id")
    .single();
  if (error || !pay) return refused("The payment could not be recorded.");
  const paid = await db.rpc("record_subscription_payment", { p_payment: pay.id, p_provider_payment_id: `manual_${pay.id.slice(0, 8)}` });
  if (paid.error) return refused("The payment could not be recorded.");
  await who.db.rpc("log_admin_action", {
    p_action: "manual payment recorded",
    p_target_type: "creator",
    p_target_id: creator.id,
    p_after: { months, payment: pay.id },
  });
  publicSiteChanged();
  return done("Payment recorded.");
}

export async function grantFreeDaysAction(data: FormData): Promise<ActionResult> {
  const creatorId = field(data, "id", 40);
  const days = Number(data.get("days"));
  const note = field(data, "note", 300);
  if (!isUuid(creatorId)) return refused("Choose a creator.");
  if (!Number.isInteger(days) || days < 1 || days > 366) return refused("Give a number of days, from 1 to 366.");
  if (note.length < 3) return refused("Say why the days are free.");
  const who = await staffAction("admin", HERE, { sensitive: true });
  if (who.stop) return who.stop;
  const { error } = await who.db.rpc("admin_grant_free_days", { p_creator: creatorId, p_days: days, p_note: note });
  if (error) return refused("The free days could not be added.");
  publicSiteChanged();
  return done(`Added ${days} free days.`);
}

/** Records that a payment was given back and removes the unused time. The money itself is returned by hand. */
export async function voidPaymentAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  const note = field(data, "note", 300);
  if (!isUuid(id)) return refused("Choose a payment.");
  if (note.length < 3) return refused("Say why, and how the money was returned.");
  const who = await staffAction("admin", HERE, { sensitive: true });
  if (who.stop) return who.stop;
  const { error } = await who.db.rpc("admin_void_payment", { p_payment: id, p_note: note });
  if (error) return refused("That payment could not be marked as given back.");
  publicSiteChanged();
  return done("Marked as refunded. Return the money at the payment provider or by hand.");
}
