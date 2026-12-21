import { describe, expect, it } from "vitest";
import { DeliveryError, type EmailSender, type OutboxStore } from "@/lib/otp/provider";
import { DevOutbox } from "@/lib/otp/providers/dev-outbox";
import { EmailCode } from "@/lib/otp/providers/email-code";

function memoryStore() {
  const rows: Array<{ channel: string; recipient: string; code: string; message: string }> = [];
  const store: OutboxStore = { add: async (entry) => void rows.push(entry) };
  return { store, rows };
}

describe("DevOutbox", () => {
  it("writes the code to the outbox instead of sending it", async () => {
    const { store, rows } = memoryStore();
    await new DevOutbox(store, { isProduction: false }).send({ phone: "+919876543210", code: "654321" });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ channel: "sms", recipient: "+919876543210", code: "654321" });
  });

  it("cannot be created in production", () => {
    const { store } = memoryStore();
    expect(() => new DevOutbox(store, { isProduction: true })).toThrow(DeliveryError);
  });
});

describe("EmailCode", () => {
  it("emails the code to the address on file", async () => {
    const sent: Array<{ to: string; subject: string; text: string }> = [];
    const sender: EmailSender = { send: async (e) => void sent.push(e) };
    await new EmailCode(sender).send({ phone: "+919876543210", code: "111222", email: "a@example.com" });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toBe("a@example.com");
    expect(sent[0]!.text).toContain("111222");
    expect(sent[0]!.text).toContain("5 minutes");
  });

  it("says plainly when there is no email address", async () => {
    const sender: EmailSender = { send: async () => {} };
    await expect(
      new EmailCode(sender).send({ phone: "+919876543210", code: "111222" }),
    ).rejects.toMatchObject({
      name: "DeliveryError",
      retryable: false,
    });
  });
});

import { effectiveSmsProvider } from "@/lib/otp/channels";

describe("which delivery is in use", () => {
  it("defaults to the developer outbox in development and staging", () => {
    expect(effectiveSmsProvider(false, undefined)).toBe("dev-outbox");
    expect(effectiveSmsProvider(false, "email-code")).toBe("email-code");
    expect(effectiveSmsProvider(false, "none")).toBe("none");
  });

  it("is always none in production, however the variable is set", () => {
    for (const configured of [undefined, "dev-outbox", "email-code", "none"] as const) {
      expect(effectiveSmsProvider(true, configured), String(configured)).toBe("none");
    }
  });
});
