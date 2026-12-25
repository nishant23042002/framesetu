import { describe, expect, it } from "vitest";
import { moveSection, PAGE_SECTIONS, readLayout } from "@/lib/creators/page-layout";

describe("readLayout", () => {
  it("uses the usual order, with everything shown, when nothing was chosen", () => {
    for (const nothing of [undefined, null, {}, "x", { order: 5, hidden: "gear" }])
      expect(readLayout(nothing)).toEqual({ order: [...PAGE_SECTIONS], hidden: [] });
  });

  it("keeps the chosen order and puts the parts it does not mention after it", () => {
    const { order } = readLayout({ order: ["portfolio", "about"] });
    expect(order.slice(0, 2)).toEqual(["portfolio", "about"]);
    expect(order).toHaveLength(PAGE_SECTIONS.length);
    expect(new Set(order).size).toBe(PAGE_SECTIONS.length);
  });

  it("drops names it does not know and repeats", () => {
    expect(readLayout({ order: ["gear", "reviews", "gear"], hidden: ["links", "nope", "links"] })).toMatchObject({ hidden: ["links"] });
    expect(readLayout({ order: ["gear", "reviews", "gear"] }).order.filter((s) => s === "gear")).toHaveLength(1);
  });
});

describe("moveSection", () => {
  it("moves one item up or down", () => {
    expect(moveSection(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
    expect(moveSection(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
  });
  it("leaves the list alone when there is nowhere to go", () => {
    expect(moveSection(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(moveSection(["a", "b"], 1, 2)).toEqual(["a", "b"]);
  });
});
