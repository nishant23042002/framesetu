import { describe, expect, it } from "vitest";
import { mergeChecks, readChecks, readFeedback } from "@/lib/creators/review";

describe("the team's review of an application", () => {
  it("keeps only notes about real steps, in the order of the form", () => {
    expect(readFeedback({ work: " Add links ", you: "Full name please", hack: "x", price: "" })).toEqual({ you: "Full name please", work: "Add links" });
    expect(Object.keys(readFeedback({ work: "a", you: "b" }))).toEqual(["you", "work"]);
    expect(readFeedback(null)).toEqual({});
    expect(readFeedback(["a"])).toEqual({});
  });

  it("records who checked what, and changes the name only when the answer changes", () => {
    const first = mergeChecks({}, ["contact", "work"], "admin-1", "2026-12-24T10:00:00Z");
    expect(first.contact).toEqual({ ok: true, by: "admin-1", at: "2026-12-24T10:00:00Z" });
    expect(first.price?.ok).toBe(false);
    const second = mergeChecks(first, ["contact", "work", "price"], "admin-2", "2026-12-25T10:00:00Z");
    expect(second.contact?.by).toBe("admin-1");
    expect(second.price).toEqual({ ok: true, by: "admin-2", at: "2026-12-25T10:00:00Z" });
    expect(readChecks(second).work?.ok).toBe(true);
    expect(readChecks({ contact: "yes" })).toEqual({});
  });
});
