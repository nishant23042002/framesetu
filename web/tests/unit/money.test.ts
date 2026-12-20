import { describe, expect, it } from "vitest";
import { formatFromPrice, formatMoney, parseMajorToMinor } from "@/lib/money/format";

describe("formatMoney", () => {
  it("groups rupees the Indian way", () => {
    expect(formatMoney(12_500_000)).toBe("₹1,25,000");
    expect(formatMoney(10_000_000)).toBe("₹1,00,000");
    expect(formatMoney(99_900)).toBe("₹999");
  });

  it("shows paise only when there are some", () => {
    expect(formatMoney(150_050)).toBe("₹1,500.50");
    expect(formatMoney(5)).toBe("₹0.05");
    expect(formatMoney(0)).toBe("₹0");
  });

  it("rejects a fractional number of minor units", () => {
    expect(() => formatMoney(10.5)).toThrow(RangeError);
    expect(() => formatMoney(Number.NaN)).toThrow(RangeError);
  });

  it("formats other currencies with their own symbol", () => {
    expect(formatMoney(2_500, "USD")).toContain("25");
    expect(formatMoney(2_500, "USD")).toContain("$");
  });
});

describe("formatFromPrice", () => {
  it("returns null when the creator has not published a price", () => {
    expect(formatFromPrice(null)).toBeNull();
    expect(formatFromPrice(undefined)).toBeNull();
  });
  it("formats a published price", () => {
    expect(formatFromPrice(2_500_000)).toBe("₹25,000");
  });
});

describe("parseMajorToMinor", () => {
  it("reads what a person types", () => {
    expect(parseMajorToMinor("1,25,000")).toBe(12_500_000);
    expect(parseMajorToMinor("₹ 1250.5")).toBe(125_050);
    expect(parseMajorToMinor("0.05")).toBe(5);
    expect(parseMajorToMinor("  999 ")).toBe(99_900);
  });
  it("refuses anything that is not a plain amount", () => {
    for (const bad of ["", "abc", "1.234", "-5", "1e5", "12.", ".5"]) {
      expect(parseMajorToMinor(bad), bad).toBeNull();
    }
  });
});
