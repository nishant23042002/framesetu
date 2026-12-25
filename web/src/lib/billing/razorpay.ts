import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/config/env";

/**
 * Razorpay, as little of it as the subscription needs: make an order on the server, let the browser's checkout
 * collect the money, then check the signature Razorpay returns before believing it. Written from Razorpay's
 * public documentation; it has not been run against a real Razorpay account (that needs the owner's keys).
 */
const API = "https://api.razorpay.com/v1";

export async function createRazorpayOrder(input: { amountMinor: number; currency: string; receipt: string }): Promise<{ id: string }> {
  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: input.amountMinor, currency: input.currency, receipt: input.receipt }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Razorpay refused the order (${res.status})`);
  const body = (await res.json()) as { id?: string };
  if (!body.id) throw new Error("Razorpay sent no order id");
  return { id: body.id };
}

/** Razorpay signs "order_id|payment_id" with the secret. Compared in constant time. */
export function razorpaySignatureOk(orderId: string, paymentId: string, signature: string, secret: string): boolean {
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
