import { describe, expect, it } from "vitest";
import { NEXT, STATUSES, albumCategoriesFor, groupAreas, kindOf, servicesFor, stylesFor } from "@/config/creator-studio";

describe("creator studio data", () => {
  it("only allows moves to statuses that exist, and finished statuses are final", () => {
    for (const from of STATUSES) for (const to of NEXT[from]) expect(STATUSES).toContain(to);
    expect(NEXT.Completed).toEqual([]);
    expect(NEXT.Cancelled).toEqual([]);
    expect(NEXT.Lost).toEqual([]);
  });

  it("offers no service twice, for any mix of crafts", () => {
    for (const crafts of [["photography"], ["videography"], ["makeup"], ["photography", "videography", "makeup"]] as const) {
      const list = servicesFor([...crafts]);
      expect(new Set(list).size).toBe(list.length);
      expect(new Set(albumCategoriesFor([...crafts])).size).toBe(albumCategoriesFor([...crafts]).length);
    }
  });

  it("offers the services the real creators named", () => {
    const all = servicesFor(["photography", "videography"]);
    for (const s of ["Baby shower", "Pre-birthday", "Model or portfolio shoot", "Maternity", "Product", "Wedding film"]) {
      expect(all).toContain(s);
    }
    expect(stylesFor(["photography"])).toEqual(expect.arrayContaining(["Candid", "Traditional"]));
    expect(servicesFor([])).toEqual([]);
  });

  it("uses the makeup questions only when makeup is the whole job", () => {
    expect(kindOf(["makeup"])).toBe("makeup");
    expect(kindOf(["makeup", "photography"])).toBe("photographer");
    expect(kindOf(["videography"])).toBe("photographer");
  });

  it("shows a whole district once, and towns under their district", () => {
    expect(groupAreas(["D:Raigad", "T:Roha", "T:Chiplun", "T:Lonavala", "D:Mumbai"])).toEqual([
      "All of Raigad",
      "Mumbai",
      "Ratnagiri: Chiplun",
      "Pune: Lonavala",
    ]);
  });
});
