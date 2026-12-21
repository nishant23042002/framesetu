import { describe, expect, it } from "vitest";
import { MAX_SHORTLIST, parseShortlist, toggleItem, type ShortlistItem } from "@/lib/shortlist/logic";

const item = (n: number): ShortlistItem => ({
  id: `c${n}`,
  name: `Sample creator 0${n}`,
  art: "linear-gradient(red, blue)",
});

describe("shortlist rules", () => {
  it("adds up to three creators and refuses the fourth", () => {
    let list: ShortlistItem[] = [];
    for (const n of [1, 2, 3]) {
      const r = toggleItem(list, item(n));
      expect(r.outcome).toBe("added");
      list = r.list;
    }
    expect(list).toHaveLength(MAX_SHORTLIST);
    const fourth = toggleItem(list, item(4));
    expect(fourth.outcome).toBe("full");
    expect(fourth.list.map((i) => i.id)).toEqual(["c1", "c2", "c3"]);
  });

  it("removes a creator that is already saved, and then there is room again", () => {
    const full = [item(1), item(2), item(3)];
    const removed = toggleItem(full, item(2));
    expect(removed.outcome).toBe("removed");
    expect(removed.list.map((i) => i.id)).toEqual(["c1", "c3"]);
    expect(toggleItem(removed.list, item(4)).outcome).toBe("added");
  });

  it("reads a stored list and ignores anything that is not a clean list", () => {
    expect(parseShortlist(null)).toEqual([]);
    expect(parseShortlist("")).toEqual([]);
    expect(parseShortlist("not json")).toEqual([]);
    expect(parseShortlist('{"a":1}')).toEqual([]);
    expect(parseShortlist(JSON.stringify([item(1), { id: 5 }, "x", null, item(1), item(2)]))).toEqual([
      item(1),
      item(2),
    ]);
    expect(parseShortlist(JSON.stringify([item(1), item(2), item(3), item(4)]))).toHaveLength(MAX_SHORTLIST);
  });
});
