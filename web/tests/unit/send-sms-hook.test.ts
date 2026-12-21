import { describe, expect, it, vi } from "vitest";
import { Webhook } from "standardwebhooks";
import { DeliveryError, type SmsProvider } from "@/lib/otp/provider";
import { handleSendSmsHook, toE164, type HookDeps } from "@/lib/otp/send-sms-hook";
import { buckets } from "@/lib/otp/rules";

const secretBase64 = Buffer.from("a-test-secret-of-at-least-32-bytes!!").toString("base64");

function signedRequest(payload: unknown, secret = secretBase64) {
  const body = JSON.stringify(payload);
  const id = "msg_test_1";
  const timestamp = new Date();
  const signature = new Webhook(secret).sign(id, timestamp, body);
  return {
    body,
    headers: {
      "webhook-id": id,
      "webhook-timestamp": String(Math.floor(timestamp.getTime() / 1000)),
      "webhook-signature": signature,
    },
  };
}

const payload = { user: { id: "u1", phone: "919876543210", email: "x@example.com" }, sms: { otp: "123456" } };

function deps(
  overrides: Partial<HookDeps> = {},
): HookDeps & { sent: Array<{ phone: string; code: string; email?: string | null }> } {
  const sent: Array<{ phone: string; code: string; email?: string | null }> = [];
  const provider: SmsProvider = { id: "fake", send: async (m) => void sent.push(m) };
  const webhook = new Webhook(secretBase64);
  return {
    sent,
    verify: (body, headers) => webhook.verify(body, headers),
    rateLimit: async () => true,
    clearRateLimit: async () => {},
    recordIssue: async () => {},
    getProvider: () => provider,
    ...overrides,
  };
}

describe("send-sms hook", () => {
  it("delivers the code for a correctly signed request", async () => {
    const d = deps();
    const result = await handleSendSmsHook(signedRequest(payload), d);
    expect(result).toEqual({ status: 200, body: {} });
    expect(d.sent).toEqual([{ phone: "+919876543210", code: "123456", email: "x@example.com" }]);
  });

  it("refuses a request signed with another secret", async () => {
    const d = deps();
    const wrong = Buffer.from("another-secret-another-secret-123456").toString("base64");
    const result = await handleSendSmsHook(signedRequest(payload, wrong), d);
    expect(result.status).toBe(401);
    expect(d.sent).toEqual([]);
  });

  it("refuses a request with no signature headers or a changed body", async () => {
    const d = deps();
    const good = signedRequest(payload);
    expect((await handleSendSmsHook({ body: good.body, headers: {} }, d)).status).toBe(401);
    expect(
      (await handleSendSmsHook({ body: good.body.replace("123456", "654321"), headers: good.headers }, d))
        .status,
    ).toBe(401);
    expect(d.sent).toEqual([]);
  });

  it("refuses a payload with an unexpected shape", async () => {
    const d = deps();
    const result = await handleSendSmsHook(signedRequest({ user: { id: "u1" }, sms: { otp: "abc" } }), d);
    expect(result.status).toBe(400);
    expect(d.sent).toEqual([]);
  });

  it("limits codes to 5 an hour per number and starts the wrong-tries count again for each code", async () => {
    const calls: Array<[string, number, number]> = [];
    const cleared: string[] = [];
    const d = deps({
      rateLimit: async (bucket, max, windowSeconds) => {
        calls.push([bucket, max, windowSeconds]);
        return true;
      },
      clearRateLimit: async (bucket) => void cleared.push(bucket),
    });
    await handleSendSmsHook(signedRequest(payload), d);
    expect(calls).toEqual([[buckets.send("+919876543210"), 5, 3600]]);
    expect(cleared).toEqual([buckets.tries("+919876543210")]);

    const blocked = deps({ rateLimit: async () => false });
    const result = await handleSendSmsHook(signedRequest(payload), blocked);
    expect(result.status).toBe(429);
    expect(result.body).toMatchObject({ error: { http_code: 429 } });
    expect(blocked.sent).toEqual([]);
  });

  it("reports delivery problems in Supabase's error shape", async () => {
    const send = vi.fn().mockRejectedValue(new DeliveryError("No SMS provider is connected yet", false));
    const r1 = await handleSendSmsHook(
      signedRequest(payload),
      deps({ getProvider: () => ({ id: "x", send }) }),
    );
    expect(r1).toEqual({
      status: 422,
      body: { error: { http_code: 422, message: "No SMS provider is connected yet" } },
    });

    const r2 = await handleSendSmsHook(
      signedRequest(payload),
      deps({
        getProvider: () => ({ id: "x", send: vi.fn().mockRejectedValue(new DeliveryError("busy", true)) }),
      }),
    );
    expect(r2.status).toBe(503);

    const r3 = await handleSendSmsHook(
      signedRequest(payload),
      deps({ getProvider: () => ({ id: "x", send: vi.fn().mockRejectedValue(new Error("boom")) }) }),
    );
    expect(r3.status).toBe(500);
    expect(JSON.stringify(r3.body)).not.toContain("boom");
  });

  it("writes numbers in E.164 form", () => {
    expect(toE164("919876543210")).toBe("+919876543210");
    expect(toE164("+919876543210")).toBe("+919876543210");
  });
});
