import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { subscriptionState, type SubscriptionState } from "./state";

export type PaymentRow = {
  id: string;
  receiptNo: string | null;
  amountMinor: number;
  currency: string;
  months: number;
  provider: string;
  status: string;
  createdAt: string;
  paidAt: string | null;
};
export type Billing = SubscriptionState & { payments: PaymentRow[] };

/** A creator's subscription and payment history, read through their own session (the database rules decide). */
export async function loadBilling(creatorId: string): Promise<Billing> {
  const supabase = await createServerSupabase();
  const [{ data: periods }, { data: payments }] = await Promise.all([
    supabase.from("creator_subscriptions").select("starts_at, ends_at").eq("creator_id", creatorId),
    supabase
      .from("subscription_payments")
      .select("id, receipt_no, amount_minor, currency, months, provider, status, created_at, paid_at")
      .eq("creator_id", creatorId)
      .neq("status", "created")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  return {
    ...subscriptionState((periods ?? []).map((p) => ({ startsAt: p.starts_at, endsAt: p.ends_at }))),
    payments: (payments ?? []).map((p) => ({
      id: p.id,
      receiptNo: p.receipt_no,
      amountMinor: Number(p.amount_minor),
      currency: p.currency,
      months: p.months,
      provider: p.provider,
      status: p.status,
      createdAt: p.created_at,
      paidAt: p.paid_at,
    })),
  };
}
