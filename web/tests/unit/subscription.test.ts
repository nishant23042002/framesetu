import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { effectiveBillingProvider, subscriptionState } from "@/lib/billing/state";
import { journey } from "@/lib/creators/journey";

vi.mock("server-only", () => ({}));
vi.mock("@/config/env", () => ({ env: {} }));

const NOW = new Date("2027-01-10T10:00:00Z");
const days = (n: number) => new Date(NOW.getTime() + n * 86_400_000).toISOString();

describe("subscriptionState", () => {
  it("is none before any payment", () => {
    expect(subscriptionState([], NOW)).toEqual({ state: "none", validUntil: null, daysLeft: null });
  });
  it("is active in the middle of a paid month", () => {
    const s = subscriptionState([{ startsAt: days(-10), endsAt: days(20) }], NOW);
    expect(s.state).toBe("active");
    expect(s.daysLeft).toBe(20);
  });
  it("warns in the last week", () => {
    expect(subscriptionState([{ startsAt: days(-25), endsAt: days(5) }], NOW).state).toBe("ending");
    expect(subscriptionState([{ startsAt: days(-23), endsAt: days(7) }], NOW).state).toBe("ending");
    expect(subscriptionState([{ startsAt: days(-22), endsAt: days(8) }], NOW).state).toBe("active");
  });
  it("is lapsed once the last period has ended, and says when", () => {
    const s = subscriptionState([{ startsAt: days(-40), endsAt: days(-10) }], NOW);
    expect(s).toMatchObject({ state: "lapsed", validUntil: days(-10), daysLeft: null });
  });
  it("counts a renewal queued after the current month", () => {
    const s = subscriptionState(
      [
        { startsAt: days(-20), endsAt: days(10) },
        { startsAt: days(10), endsAt: days(40) },
      ],
      NOW,
    );
    expect(s.state).toBe("active");
    expect(s.daysLeft).toBe(40);
  });
  it("is not active for a period that has not started yet", () => {
    expect(subscriptionState([{ startsAt: days(2), endsAt: days(32) }], NOW).state).toBe("lapsed");
  });
});

describe("effectiveBillingProvider", () => {
  it("uses Razorpay only when both keys exist", () => {
    expect(effectiveBillingProvider(true, "key_id_1", "secret_12")).toBe("razorpay");
    expect(effectiveBillingProvider(true, "key_id_1", undefined)).toBe("none");
  });
  it("offers the test checkout in development and staging only", () => {
    expect(effectiveBillingProvider(false)).toBe("test");
    expect(effectiveBillingProvider(true)).toBe("none");
  });
});

describe("razorpaySignatureOk", () => {
  it("accepts Razorpay's signature and refuses anything else", async () => {
    const { razorpaySignatureOk } = await import("@/lib/billing/razorpay");
    const good = createHmac("sha256", "topsecret1").update("order_A|pay_B").digest("hex");
    expect(razorpaySignatureOk("order_A", "pay_B", good, "topsecret1")).toBe(true);
    expect(razorpaySignatureOk("order_A", "pay_C", good, "topsecret1")).toBe(false);
    expect(razorpaySignatureOk("order_A", "pay_B", good.slice(0, -1) + "0", "topsecret1")).toBe(false);
    expect(razorpaySignatureOk("order_A", "pay_B", "short", "topsecret1")).toBe(false);
  });
});

describe("journey", () => {
  const j = (status: Parameters<typeof journey>[0]["status"], sub: Parameters<typeof journey>[0]["subscription"], ready = false) =>
    journey({ status, readyToSend: ready, subscription: sub });
  const current = (x: ReturnType<typeof journey>) => x.steps.find((s) => s.state === "current")?.key;

  it("starts at building the page, with free registration said plainly", () => {
    const x = j("draft", "none");
    expect(current(x)).toBe("build");
    expect(x.text).toMatch(/free/i);
    expect(x.cta?.href).toBe("/creator/profile");
    expect(j("draft", "none", true).cta?.href).toBe("/creator#send");
  });
  it("waits for the team once the page is sent", () => {
    expect(current(j("pending", "none"))).toBe("approval");
  });
  it("asks for the subscription after approval, never before", () => {
    expect(current(j("approved", "none"))).toBe("subscribe");
    expect(j("approved", "none").cta?.href).toBe("/creator/subscription");
    expect(j("draft", "none").cta?.href).not.toBe("/creator/subscription");
  });
  it("is live only when approved and paid", () => {
    expect(j("approved", "active").live).toBe(true);
    expect(j("approved", "ending").live).toBe(true);
    expect(j("approved", "lapsed").live).toBe(false);
    expect(j("approved", "lapsed").headline).toMatch(/ended/i);
    expect(j("pending", "active").live).toBe(false);
  });
  it("shows a paused page without a next step", () => {
    const x = j("suspended", "active");
    expect(x.cta).toBeNull();
    expect(x.live).toBe(false);
  });
});
