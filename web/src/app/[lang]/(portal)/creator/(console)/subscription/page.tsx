import type { Metadata } from "next";
import { Suspense } from "react";
import { SubscribeButton } from "@/components/creator/SubscribeButton";
import { SUBSCRIPTION } from "@/config/billing";
import { env, isProduction } from "@/config/env";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { loadBilling } from "@/lib/billing/load";
import { effectiveBillingProvider } from "@/lib/billing/state";
import { loadWorkspace } from "@/lib/creators/workspace";
import { formatMoney } from "@/lib/money/format";
import "@/styles/creator-home.css";
import "@/styles/studio-plan.css";

export const metadata: Metadata = { title: "Subscription" };

export default function SubscriptionPage() {
  return (
    <Suspense fallback={null}>
      <Body />
    </Suspense>
  );
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const STATE_LABEL = { none: "Not started", active: "Active", ending: "Ending soon", lapsed: "Ended" } as const;

async function Body() {
  const locale = await getLocale();
  const user = await requireRole("creator", "/creator/subscription", locale);
  const w = await loadWorkspace(user.id);
  if (!w.creator) return <p className="ch-lead">There is no creator page for you yet.</p>;
  const b = await loadBilling(w.creator.id);
  const price = formatMoney(SUBSCRIPTION.amountMinor);
  const provider = effectiveBillingProvider(isProduction, env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET);
  const approved = w.creator.status === "approved";
  const paid = b.state === "active" || b.state === "ending";
  const cta = b.state === "none" ? "Start subscription" : paid ? "Renew now" : "Renew subscription";

  const left = paid && b.daysLeft !== null ? Math.min(100, Math.max(4, Math.round((b.daysLeft / 30) * 100))) : null;

  return (
    <div className="sb">
      <header className="sx-head">
        <div>
          <h1>Your plan</h1>
          <p>Registration is free. You pay {price} a month to be on the website, and only after the team approves your page.</p>
        </div>
      </header>

      <section className="sb-now" data-state={b.state}>
        <div>
          <span className="ch-chip" data-state={b.state}>{STATE_LABEL[b.state]}</span>
          <p className="sb-price"><b>{price}</b> a month</p>
          {b.validUntil ? (
            <p>
              {paid ? "Valid until " : "Ended on "}
              <b>{day(b.validUntil)}</b>
              {paid && b.daysLeft !== null ? ` · ${b.daysLeft} day${b.daysLeft === 1 ? "" : "s"} left` : ""}
            </p>
          ) : (
            <p>Your page goes live the moment you subscribe.</p>
          )}
          {left !== null ? <div className="sb-left" aria-hidden="true"><i style={{ width: `${left}%` }} /></div> : null}
          {b.state === "ending" ? <p>Renew now and the new month starts after this one ends. You lose nothing.</p> : null}
          {b.state === "lapsed" ? <p>Your page is hidden from the website until you renew. Your photos and details are safe.</p> : null}
        </div>
        <div className="sb-act">
          {!approved ? (
            <p>You can subscribe once the team has approved your page. Until then there is nothing to pay.</p>
          ) : provider === "none" ? (
            <p>Payments are not open yet. Your page stays ready; we will tell you the day they open.</p>
          ) : (
            <>
              <SubscribeButton label={cta} amount={price} className="sx-btn sx-gold" />
              <small>{provider === "test" ? "Test mode: no money moves." : "Secure payment by Razorpay: UPI, cards and net banking."}</small>
            </>
          )}
        </div>
      </section>

      <div className="sb-two">
        <section className="sx-card sb-pad">
          <h2>What you get</h2>
          <ul className="sb-list">
            <li>Your professional page, with your portfolio, packages and prices, shown on FrameSetu.</li>
            <li>Discovery by customers looking for creators in your area.</li>
            <li>Customer enquiries sent straight to you.</li>
            <li>A presence you can share: one clean link for your work.</li>
          </ul>
          <p className="sb-fine">FrameSetu does not guarantee a fixed number of enquiries or bookings.</p>
        </section>

        <section className="sx-card sb-pad">
          <h2>Payments</h2>
          {b.payments.length === 0 ? (
            <p className="sb-fine">No payments yet. Your receipts will appear here.</p>
          ) : (
            <ul className="sb-paid">
              {b.payments.map((p) => (
                <li key={p.id}>
                  <span>
                    <b>{day(p.paidAt ?? p.createdAt)}</b>
                    <small>
                      {p.receiptNo ? <span>{p.receiptNo}</span> : "No receipt"} · {p.months} month{p.months === 1 ? "" : "s"}
                      {p.provider === "test" ? " (test)" : p.provider === "manual" ? " (recorded by the team)" : ""}
                    </small>
                  </span>
                  <span className="sb-amount">
                    {formatMoney(p.amountMinor, p.currency)}
                    <span className="ch-chip" data-state={p.status === "paid" ? "active" : "lapsed"}>{p.status === "paid" ? "Paid" : p.status === "failed" ? "Not completed" : p.status}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="sx-card sb-pad">
        <h2>Understanding your business economics</h2>
        <p className="sb-fine">Your earnings depend on the bookings you secure, your service pricing and your operating costs. For example:</p>
        <dl className="sb-sums">
          <div><dt>Monthly subscription</dt><dd>{formatMoney(SUBSCRIPTION.amountMinor)}</dd></div>
          <div><dt>Example booking value</dt><dd>{formatMoney(1_000_000)}</dd></div>
          <div><dt>Your earnings</dt><dd>Depends on your actual costs</dd></div>
        </dl>
        <p className="sb-fine">One successful booking may help you recover your monthly subscription cost, depending on your profit margin.</p>
      </section>
    </div>
  );
}
