import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Chip, Empty, PageHead, SearchForm } from "@/components/admin/ui";
import { SUBSCRIPTION } from "@/config/billing";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { one, searchTerm } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import { subscriptionState } from "@/lib/billing/state";
import { istDate, startOfMonthIst } from "@/lib/dates";
import { formatMoney } from "@/lib/money/format";
import { createServerSupabase } from "@/lib/supabase/server";
import { grantFreeDaysAction, recordManualPaymentAction, voidPaymentAction } from "./actions";

export const metadata: Metadata = { title: "Subscriptions", robots: { index: false, follow: false } };

export default function SubscriptionsPage({ searchParams }: PageProps<"/[lang]/admin/subscriptions">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const STATE = {
  none: { label: "Not started", tone: "off" },
  active: { label: "Active", tone: "ok" },
  ending: { label: "Ending soon", tone: "warn" },
  lapsed: { label: "Ended", tone: "bad" },
} as const;
const PROVIDER: Record<string, string> = { razorpay: "Online", manual: "Recorded by hand", test: "Test", complimentary: "Free days" };

async function Body({ searchParams }: { searchParams: PageProps<"/[lang]/admin/subscriptions">["searchParams"] }) {
  const locale = await getLocale();
  await requireRole("admin", localizedPath(locale, "/admin/subscriptions"), locale);
  const q = await searchParams;
  const term = searchTerm(q.q).toLowerCase();
  const state = one(q.state);

  const supabase = await createServerSupabase();
  const [{ data: creators }, { data: periods }, { data: payments }] = await Promise.all([
    supabase.from("creators").select("id, business_name, status, is_demo").order("business_name"),
    supabase.from("creator_subscriptions").select("creator_id, starts_at, ends_at"),
    supabase
      .from("subscription_payments")
      .select("id, creator_id, receipt_no, amount_minor, months, paid_at, provider, status, note, created_at")
      .in("status", ["paid", "refunded"])
      .order("paid_at", { ascending: false })
      .limit(500),
  ]);
  const nameOf = new Map((creators ?? []).map((c) => [c.id, c.business_name]));

  const all = (creators ?? [])
    .filter((c) => !c.is_demo && (c.status === "approved" || c.status === "suspended"))
    .map((c) => ({
      ...c,
      sub: subscriptionState((periods ?? []).filter((p) => p.creator_id === c.id).map((p) => ({ startsAt: p.starts_at, endsAt: p.ends_at }))),
    }));
  const rows = all.filter(
    (r) =>
      (!term || r.business_name.toLowerCase().includes(term)) &&
      (!state || (state === "paid" ? r.sub.state === "active" || r.sub.state === "ending" : r.sub.state === "none" || r.sub.state === "lapsed")),
  );
  const history = (payments ?? [])
    .filter((p) => !term || (nameOf.get(p.creator_id) ?? "").toLowerCase().includes(term) || (p.receipt_no ?? "").toLowerCase().includes(term))
    .slice(0, 100);
  const since = startOfMonthIst();
  const thisMonth = (payments ?? [])
    .filter((p) => p.status === "paid" && (p.provider === "razorpay" || p.provider === "manual") && p.paid_at && p.paid_at >= since)
    .reduce((n, p) => n + Number(p.amount_minor), 0);
  const count = (s: string) => all.filter((r) => r.sub.state === s).length;
  const base = localizedPath(locale, "/admin/subscriptions");

  return (
    <>
      <PageHead title="Subscriptions">A creator is on the website only when their page is approved and a paid period covers today. Placeholder creators are not listed.</PageHead>

      <div className="pt-kpis">
        <Link href={`${base}?state=paid`}>
          <b>{count("active") + count("ending")}</b>
          <span>Active</span>
        </Link>
        <Link href={`${base}?state=paid`}>
          <b>{count("ending")}</b>
          <span>Ending soon</span>
        </Link>
        <Link href={`${base}?state=unpaid`}>
          <b>{count("none") + count("lapsed")}</b>
          <span>Not paid or ended</span>
        </Link>
        <Link href={base}>
          <b>{formatMoney(thisMonth)}</b>
          <span>Received this month</span>
        </Link>
      </div>

      <SearchForm q={searchTerm(q.q)} placeholder="Creator or receipt number (FS-2026-000001)">
        <select name="state" defaultValue={state} aria-label="Plan">
          <option value="">Every plan</option>
          <option value="paid">Active</option>
          <option value="unpaid">Not paid or ended</option>
        </select>
      </SearchForm>

      <Card title="Approved creators" lead="Recording money or giving free days needs a fresh sign-in code.">
        {rows.length === 0 ? (
          <p className="pt-muted">{term || state ? "Nothing matches." : "No approved creators yet."}</p>
        ) : (
          <ul className="pt-rows">
            {rows.map((r) => (
              <li key={r.id} className="pt-rowitem">
                <span className="pt-main-text">
                  <b>
                    {r.business_name}
                    {r.status === "suspended" ? " (paused)" : ""}
                  </b>
                  <span>{r.sub.validUntil ? `Valid until ${istDate(r.sub.validUntil)}` : "Never paid"}</span>
                </span>
                <Chip tone={STATE[r.sub.state].tone}>{STATE[r.sub.state].label}</Chip>
                <details className="pt-more pt-wide">
                  <summary>Record a payment or give free days</summary>
                  <ActionForm action={recordManualPaymentAction} className="pt-form" label={`Record a payment for ${r.business_name}`} resetOnDone>
                    <input type="hidden" name="id" value={r.id} />
                    <div className="pt-inline">
                      <input name="reference" placeholder="UPI or cash reference" aria-label={`How ${r.business_name} paid`} maxLength={300} />
                      <select name="months" aria-label="Months paid" defaultValue="1">
                        {[1, 2, 3, 6, 12].map((m) => (
                          <option key={m} value={m}>
                            {m} {m === 1 ? "month" : "months"}, {formatMoney(SUBSCRIPTION.amountMinor * m)}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="pt-btn pt-btn-quiet" disabled={r.status !== "approved"}>
                        Record payment
                      </button>
                    </div>
                  </ActionForm>
                  <ActionForm action={grantFreeDaysAction} className="pt-form" label={`Free days for ${r.business_name}`} resetOnDone>
                    <input type="hidden" name="id" value={r.id} />
                    <div className="pt-inline">
                      <input name="days" inputMode="numeric" placeholder="Days" aria-label="Number of free days" maxLength={3} />
                      <input name="note" placeholder="Why" aria-label="Why the days are free" maxLength={300} />
                      <button type="submit" className="pt-btn pt-btn-quiet">
                        Give free days
                      </button>
                    </div>
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Payment history" lead="Marking a payment as refunded records it and removes the unused time. It does not move money: return it at the payment provider or by hand.">
        {history.length === 0 ? (
          <Empty>No payments.</Empty>
        ) : (
          <table className="pt-table">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Creator</th>
                <th>Amount</th>
                <th>How</th>
                <th>Date</th>
                <th>Refund</th>
              </tr>
            </thead>
            <tbody>
              {history.map((p) => (
                <tr key={p.id}>
                  <th scope="row" data-label="Receipt">
                    {p.receipt_no ?? "-"}
                  </th>
                  <td data-label="Creator">{nameOf.get(p.creator_id) ?? "Removed"}</td>
                  <td data-label="Amount">{formatMoney(Number(p.amount_minor))}</td>
                  <td data-label="How">
                    {PROVIDER[p.provider] ?? p.provider}
                    {p.note ? <span className="pt-muted"> · {p.note}</span> : null}
                  </td>
                  <td data-label="Date">{istDate(p.paid_at)}</td>
                  <td data-label="Refund">
                    {p.status === "refunded" ? (
                      <Chip tone="bad">Refunded</Chip>
                    ) : (
                      <details className="pt-more">
                        <summary>Mark as refunded</summary>
                        <ActionForm action={voidPaymentAction} className="pt-form" label={`Refund ${p.receipt_no ?? "payment"}`}>
                          <input type="hidden" name="id" value={p.id} />
                          <input className="pt-select" name="note" placeholder="Why, and how it was returned" aria-label="Why, and how it was returned" maxLength={300} />
                          <button
                            type="submit"
                            className="pt-btn pt-btn-danger"
                            data-confirm="This records the refund and removes the unused time. It does not send any money back."
                            data-danger=""
                            data-confirm-label="Record the refund"
                          >
                            Record refund
                          </button>
                        </ActionForm>
                      </details>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
