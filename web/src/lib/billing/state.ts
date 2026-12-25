import { SUBSCRIPTION } from "@/config/billing";

/**
 * What a creator's subscription looks like right now, worked out from the paid periods alone (the database does
 * the same sum when it decides who is public). Pure, so it is tested without a database.
 *
 *   none      nothing has ever been paid
 *   active    a paid period covers now
 *   ending    active, and fewer than SUBSCRIPTION.warnDays days are left
 *   lapsed    paid before, nothing covers now
 */
export type Period = { startsAt: string; endsAt: string };
export type SubscriptionState = {
  state: "none" | "active" | "ending" | "lapsed";
  /** The end of the period that covers now, or of the last one that did. */
  validUntil: string | null;
  daysLeft: number | null;
};

const DAY = 86_400_000;

export function subscriptionState(periods: Period[], now = new Date()): SubscriptionState {
  if (periods.length === 0) return { state: "none", validUntil: null, daysLeft: null };
  const t = now.getTime();
  const latest = periods.reduce((a, b) => (new Date(b.endsAt) > new Date(a.endsAt) ? b : a));
  const covering = periods.some((p) => new Date(p.startsAt).getTime() <= t && new Date(p.endsAt).getTime() > t);
  if (!covering) return { state: "lapsed", validUntil: latest.endsAt, daysLeft: null };
  // Renewals are queued back to back, so what is left is measured to the end of the last period.
  const daysLeft = Math.max(0, Math.ceil((new Date(latest.endsAt).getTime() - t) / DAY));
  return { state: daysLeft <= SUBSCRIPTION.warnDays ? "ending" : "active", validUntil: latest.endsAt, daysLeft };
}

export type BillingProvider = "razorpay" | "test" | "none";

/**
 * Which way a payment is taken. Razorpay when both keys are present; the test checkout (a stand-in that behaves
 * the same but moves no money) in development and staging only. A production site without keys takes no payments
 * and says so, rather than showing a button that cannot work.
 */
export function effectiveBillingProvider(appIsProduction: boolean, keyId?: string, keySecret?: string): BillingProvider {
  if (keyId && keySecret) return "razorpay";
  return appIsProduction ? "none" : "test";
}
