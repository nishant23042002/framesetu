"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { cancelPaymentAction, confirmRazorpayAction, confirmTestPaymentAction, startPaymentAction } from "@/app/[lang]/(portal)/creator/billing-actions";

type RazorpayOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill?: Record<string, string>;
  theme?: { color: string };
  modal?: { ondismiss?: () => void };
  handler: (r: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => void;
};
declare global {
  interface Window {
    Razorpay?: new (o: RazorpayOptions) => { open(): void; on(e: string, f: () => void): void };
  }
}

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

/**
 * The Pay / Renew button. In production it opens Razorpay's checkout. In development and staging it opens a test
 * checkout that behaves the same way (choose, pay, confirmation) but moves no money, so the whole experience can be
 * tried exactly as a creator would meet it. The server decides which of the two is in use.
 */
export function SubscribeButton({ label, amount, className }: { label: string; amount: string; className?: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [test, setTest] = useState<{ paymentId: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (test && !d.open) d.showModal();
    if (!test && d.open) d.close();
  }, [test]);

  const begin = () =>
    start(async () => {
      setError("");
      const r = await startPaymentAction();
      if (!r.ok) return setError(r.error);
      if (r.provider === "test") return setTest({ paymentId: r.paymentId });
      if (!(await loadRazorpay()) || !window.Razorpay) {
        await cancelPaymentAction(r.paymentId);
        return setError("The payment window could not load. Check your connection and try again.");
      }
      const box = new window.Razorpay({
        key: r.keyId,
        order_id: r.orderId,
        amount: r.amountMinor,
        currency: "INR",
        name: "FrameSetu",
        description: `Creator subscription, 1 month (${r.name})`,
        theme: { color: "#0a1226" },
        modal: { ondismiss: () => void cancelPaymentAction(r.paymentId) },
        handler: (res) =>
          start(async () => {
            const done = await confirmRazorpayAction({ paymentId: r.paymentId, razorpayPaymentId: res.razorpay_payment_id, signature: res.razorpay_signature });
            if (!done.ok) return setError(done.error);
            router.refresh();
          }),
      });
      box.open();
    });

  const payTest = () =>
    start(async () => {
      if (!test) return;
      const done = await confirmTestPaymentAction(test.paymentId);
      if (!done.ok) return setError(done.error);
      setTest(null);
      router.refresh();
    });
  const cancelTest = () => {
    if (test) void cancelPaymentAction(test.paymentId);
    setTest(null);
  };

  return (
    <>
      <button type="button" className={className ?? "ch-btn"} onClick={begin} disabled={busy}>
        {busy && !test ? "One moment…" : label}
      </button>
      {error ? <p className="ch-err" role="alert">{error}</p> : null}
      <dialog ref={dialog} className="ch-dialog" onClose={cancelTest} aria-labelledby="ch-test-title">
        <p className="ch-eyebrow">Test checkout</p>
        <h2 id="ch-test-title">Pay {amount}</h2>
        <p>This is the stand-in for the real payment window. It works the same way but no money moves.</p>
        <div className="ch-dialog-row">
          <button type="button" className="ch-btn" onClick={payTest} disabled={busy}>{busy ? "Paying…" : `Pay ${amount} (test)`}</button>
          <button type="button" className="ch-btn ch-btn-quiet" onClick={cancelTest} disabled={busy}>Cancel</button>
        </div>
      </dialog>
    </>
  );
}
