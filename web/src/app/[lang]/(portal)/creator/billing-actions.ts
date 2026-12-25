"use server";

import { z } from "zod";
import { SUBSCRIPTION } from "@/config/billing";
import { env, isProduction } from "@/config/env";
import { getCurrentUser } from "@/lib/auth/user";
import { effectiveBillingProvider } from "@/lib/billing/state";
import { createRazorpayOrder, razorpaySignatureOk } from "@/lib/billing/razorpay";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * Paying the creator subscription. The browser only ever asks; every step that matters (making the order,
 * believing the payment, adding the paid period) happens here, on the server, for the signed-in creator's own
 * profile. A payment is recorded through one database function that cannot run twice for the same payment.
 */
export type StartResult =
  | { ok: true; provider: "test"; paymentId: string; amountMinor: number }
  | { ok: true; provider: "razorpay"; paymentId: string; orderId: string; keyId: string; amountMinor: number; name: string }
  | { ok: false; error: string };
export type PayResult = { ok: true; validUntil: string } | { ok: false; error: string };

async function ownCreator() {
  const user = await getCurrentUser();
  if (!user || !user.roles.includes("creator")) return null;
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("creators").select("id, status, business_name").eq("user_id", user.id).maybeSingle();
  return data ? { user, creator: data } : null;
}

export async function startPaymentAction(): Promise<StartResult> {
  const me = await ownCreator();
  if (!me) return { ok: false, error: "There is no creator page for you yet." };
  if (me.creator.status !== "approved") {
    return { ok: false, error: "You can subscribe once the team has approved your page." };
  }
  const provider = effectiveBillingProvider(isProduction, env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET);
  if (provider === "none") return { ok: false, error: "Payments are not open yet. Please try again soon." };

  const admin = createAdminSupabase();
  // A person who taps Pay again and again should not leave a pile of open orders behind.
  const since = new Date(Date.now() - 3_600_000).toISOString();
  const { count } = await admin
    .from("subscription_payments")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", me.creator.id)
    .eq("status", "created")
    .gte("created_at", since);
  if ((count ?? 0) >= 5) return { ok: false, error: "Too many unfinished payments. Please wait a little and try again." };

  const { data: pay, error } = await admin
    .from("subscription_payments")
    .insert({
      creator_id: me.creator.id,
      amount_minor: SUBSCRIPTION.amountMinor,
      currency: SUBSCRIPTION.currency,
      months: SUBSCRIPTION.months,
      provider,
    })
    .select("id")
    .single();
  if (error || !pay) return { ok: false, error: "Could not start the payment. Please try again." };

  if (provider === "test") return { ok: true, provider, paymentId: pay.id, amountMinor: SUBSCRIPTION.amountMinor };

  try {
    const order = await createRazorpayOrder({ amountMinor: SUBSCRIPTION.amountMinor, currency: SUBSCRIPTION.currency, receipt: pay.id.slice(0, 40) });
    await admin.from("subscription_payments").update({ provider_order_id: order.id }).eq("id", pay.id);
    return {
      ok: true,
      provider,
      paymentId: pay.id,
      orderId: order.id,
      keyId: env.RAZORPAY_KEY_ID!,
      amountMinor: SUBSCRIPTION.amountMinor,
      name: me.creator.business_name,
    };
  } catch {
    await admin.from("subscription_payments").update({ status: "failed", note: "order could not be created" }).eq("id", pay.id);
    return { ok: false, error: "The payment service did not answer. Nothing was charged. Please try again." };
  }
}

async function openPaymentOf(creatorId: string, paymentId: string) {
  const { data } = await createAdminSupabase()
    .from("subscription_payments")
    .select("id, creator_id, provider, provider_order_id, status")
    .eq("id", paymentId)
    .eq("creator_id", creatorId)
    .maybeSingle();
  return data;
}

async function record(paymentId: string, providerPaymentId: string): Promise<PayResult> {
  const { data, error } = await createAdminSupabase().rpc("record_subscription_payment", {
    p_payment: paymentId,
    p_provider_payment_id: providerPaymentId,
  });
  if (error || !data) return { ok: false, error: "The payment went through but could not be recorded. Please contact the FrameSetu team with your payment id." };
  return { ok: true, validUntil: data };
}

const razorpayInput = z.object({ paymentId: z.uuid(), razorpayPaymentId: z.string().min(5).max(60), signature: z.string().min(20).max(200) });

export async function confirmRazorpayAction(input: unknown): Promise<PayResult> {
  const me = await ownCreator();
  const parsed = razorpayInput.safeParse(input);
  if (!me || !parsed.success || !env.RAZORPAY_KEY_SECRET) return { ok: false, error: "That payment could not be checked." };
  const pay = await openPaymentOf(me.creator.id, parsed.data.paymentId);
  if (!pay || pay.provider !== "razorpay" || !pay.provider_order_id) return { ok: false, error: "That payment could not be found." };
  if (!razorpaySignatureOk(pay.provider_order_id, parsed.data.razorpayPaymentId, parsed.data.signature, env.RAZORPAY_KEY_SECRET)) {
    return { ok: false, error: "That payment could not be verified." };
  }
  return record(pay.id, parsed.data.razorpayPaymentId);
}

/** The stand-in checkout of development and staging. Refused outright in production. */
export async function confirmTestPaymentAction(paymentId: string): Promise<PayResult> {
  const me = await ownCreator();
  if (!me || isProduction || !z.uuid().safeParse(paymentId).success) return { ok: false, error: "That payment could not be found." };
  const pay = await openPaymentOf(me.creator.id, paymentId);
  if (!pay || pay.provider !== "test") return { ok: false, error: "That payment could not be found." };
  return record(pay.id, `test_${pay.id.slice(0, 8)}`);
}

export async function cancelPaymentAction(paymentId: string): Promise<{ ok: true }> {
  const me = await ownCreator();
  if (me && z.uuid().safeParse(paymentId).success) {
    await createAdminSupabase()
      .from("subscription_payments")
      .update({ status: "failed", note: "cancelled by the creator" })
      .eq("id", paymentId)
      .eq("creator_id", me.creator.id)
      .eq("status", "created");
  }
  return { ok: true };
}
