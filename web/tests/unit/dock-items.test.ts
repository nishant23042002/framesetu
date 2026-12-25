import { describe, expect, it } from "vitest";
import { DOCK_ITEMS } from "@/config/nav";
import { features } from "@/config/flags";

describe("the phone dock", () => {
  it("has five tabs with unique ids, and never the Our Story link", () => {
    expect(DOCK_ITEMS).toHaveLength(5);
    expect(new Set(DOCK_ITEMS.map((i) => i.id)).size).toBe(5);
    expect(DOCK_ITEMS.some((i) => i.id.includes("story"))).toBe(false);
  });

  it("gives every tab a section to scroll to while its page is not built", () => {
    for (const item of DOCK_ITEMS) expect(item.target).toMatch(/^[a-z-]+$/);
    const unbuilt = DOCK_ITEMS.filter((i) => !features[i.feature]);
    // Search is built, so every tab now goes to a real page.
    expect(unbuilt).toEqual([]);
  });
});
