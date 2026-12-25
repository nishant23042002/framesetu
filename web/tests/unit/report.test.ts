import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import { REPORT_REASONS, reportSchema } from "@/lib/creators/report";

const good = () => ({
  targetType: "creator",
  targetId: "c1000000-0000-4000-8000-000000000001",
  reason: "wrong",
  details: "",
  contact: "",
  trap: "",
});

describe("the report form", () => {
  it("accepts a reason on its own, with no contact", () => {
    expect(reportSchema.safeParse(good()).success).toBe(true);
    expect(reportSchema.safeParse({ ...good(), targetType: "item" }).success).toBe(true);
  });

  it("refuses an unknown reason, target or id", () => {
    expect(reportSchema.safeParse({ ...good(), reason: "because" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...good(), targetType: "user" }).success).toBe(false);
    expect(reportSchema.safeParse({ ...good(), targetId: "1 or 1=1" }).success).toBe(false);
  });

  it("asks for words when the reason is something else", () => {
    expect(reportSchema.safeParse({ ...good(), reason: "other", details: "   " }).success).toBe(false);
    expect(reportSchema.safeParse({ ...good(), reason: "other", details: "My shop is closed" }).success).toBe(true);
  });

  it("keeps to the lengths the database allows", () => {
    expect(reportSchema.safeParse({ ...good(), details: "x".repeat(2001) }).success).toBe(false);
    expect(reportSchema.safeParse({ ...good(), contact: "x".repeat(201) }).success).toBe(false);
    for (const label of Object.values(REPORT_REASONS)) expect(label.length).toBeLessThanOrEqual(80);
  });

  it("has a visible label for every reason", () => {
    expect(Object.keys(en.report.reasons).sort()).toEqual(Object.keys(REPORT_REASONS).sort());
  });
});
