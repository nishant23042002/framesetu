import { describe, expect, it } from "vitest";
import { tally } from "@/lib/creators/tally";

describe("the studio's status light", () => {
  it("says Live only when the page is approved and paid for", () => {
    expect(tally("approved", "active")).toMatchObject({ label: "Live", tone: "live" });
    for (const status of ["draft", "pending", "rejected", "suspended"] as const)
      expect(tally(status, "active").tone).not.toBe("live");
  });

  it("sends an approved creator without a plan to the plan page", () => {
    expect(tally("approved", "none")).toEqual({ label: "Approved, not live yet", tone: "wait", href: "/creator/subscription" });
    expect(tally("approved", "lapsed")).toEqual({ label: "Hidden, plan ended", tone: "stop", href: "/creator/subscription" });
  });

  it("counts down the last days of a plan", () => {
    expect(tally("approved", "ending", 1).label).toBe("Live, 1 day left");
    expect(tally("approved", "ending", 4).label).toBe("Live, 4 days left");
  });

  it("says so when the creator has hidden their own page", () => {
    expect(tally("approved", "active", 40, true)).toEqual({ label: "Hidden by you", tone: "idle", href: "/creator" });
    // A plan that ended matters more: switching the page back on would not show it.
    expect(tally("approved", "lapsed", null, true).label).toBe("Hidden, plan ended");
  });

  it("explains every state before approval", () => {
    expect(tally("draft", "none").label).toBe("Draft");
    expect(tally("pending", "none").label).toBe("In review");
    expect(tally("rejected", "none").label).toBe("Changes needed");
    expect(tally("suspended", "active").label).toBe("Paused by the team");
  });
});
