import { describe, expect, it } from "vitest";
import { isDemoPhone, maskEmail, maskPhone, normalizePhone } from "@/lib/auth/phone";

describe("normalizePhone", () => {
  it("accepts the ways people type an Indian mobile number", () => {
    for (const input of [
      "9876543210",
      "98765 43210",
      "+91 98765 43210",
      "+919876543210",
      "09876543210",
      "91-98765-43210",
    ]) {
      const result = normalizePhone(input);
      expect(result, input).toEqual({ ok: true, e164: "+919876543210", isDemo: false });
    }
  });

  it("refuses numbers that cannot be real", () => {
    expect(normalizePhone("")).toEqual({ ok: false, reason: "empty" });
    expect(normalizePhone("   ")).toEqual({ ok: false, reason: "empty" });
    for (const input of ["12345", "5876543210", "98765432", "abcdefghij", "+14155550123", "+447911123456"]) {
      expect(normalizePhone(input), input).toEqual({ ok: false, reason: "invalid" });
    }
  });

  it("accepts the demo numbers only where demo data is allowed", () => {
    expect(normalizePhone("+91 00000 00101")).toEqual({ ok: false, reason: "invalid" });
    expect(normalizePhone("00000 00101", { allowDemo: true })).toEqual({
      ok: true,
      e164: "+910000000101",
      isDemo: true,
    });
    expect(normalizePhone("+910000000001", { allowDemo: true })).toEqual({
      ok: true,
      e164: "+910000000001",
      isDemo: true,
    });
    expect(isDemoPhone("+910000000101")).toBe(true);
    expect(isDemoPhone("+919876543210")).toBe(false);
  });
});

describe("masking", () => {
  it("hides most of a number and an email", () => {
    expect(maskPhone("+919876543210")).toBe("+91 ••••• ••210");
    expect(maskEmail("someone@example.com")).toBe("s•••@example.com");
    expect(maskEmail("not-an-email")).toBe("not-an-email");
  });
});
