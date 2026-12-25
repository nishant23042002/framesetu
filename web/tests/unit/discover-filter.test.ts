import { describe, expect, it } from "vitest";
import {
  NO_FILTERS,
  creatorHref,
  filterHref,
  filterListings,
  readFilters,
  searchWords,
  type FilterWords,
} from "@/lib/catalog/filter";
import type { Listing } from "@/lib/catalog/types";

const words: FilterWords = {
  categories: { photography: "Photography", "beauty-and-makeup": "Beauty and makeup" },
  styles: { candid: "Candid", "hd-bridal": "HD Bridal" },
  places: { r: "Raigad", a: "Alibag", p: "Panvel" },
  placeIds: { raigad: "r", alibag: "a", panvel: "p" },
};

function listing(name: string, over: Partial<Listing>): Listing {
  return {
    card: { id: name, name, slug: name.toLowerCase(), areaSlug: null } as Listing["card"],
    categories: ["photography"],
    areaIds: [],
    styles: [],
    tagline: null,
    services: [],
    ...over,
  };
}

const all = [
  listing("Sahyadri", { areaIds: ["a", "r"], styles: ["Candid"], services: ["Wedding"] }),
  listing("Lotus", { categories: ["beauty-and-makeup"], areaIds: ["p", "r"], styles: ["HD Bridal"] }),
];
const names = (l: Listing[]) => l.map((x) => x.card.name);

describe("searching and filtering creators", () => {
  it("keeps everything when nothing is chosen", () => {
    expect(names(filterListings(all, NO_FILTERS, words))).toEqual(["Sahyadri", "Lotus"]);
  });

  it("filters by type of work, style and place together", () => {
    expect(names(filterListings(all, { ...NO_FILTERS, place: "raigad" }, words))).toEqual(["Sahyadri", "Lotus"]);
    expect(names(filterListings(all, { ...NO_FILTERS, place: "raigad", style: "candid" }, words))).toEqual(["Sahyadri"]);
    expect(names(filterListings(all, { ...NO_FILTERS, category: "beauty-and-makeup", place: "alibag" }, words))).toEqual([]);
  });

  it("searches names, services, places and kinds of work, ignoring small words", () => {
    const search = (q: string) => names(filterListings(all, { ...NO_FILTERS, q }, words));
    expect(search("wedding photographer in Alibag")).toEqual(["Sahyadri"]);
    expect(search("makeup near panvel")).toEqual(["Lotus"]);
    expect(search("lotus")).toEqual(["Lotus"]);
    expect(search("drone")).toEqual([]);
  });

  it("does not split Marathi words", () => {
    expect(searchWords("अलिबाग फोटो")).toEqual(["अलिबाग", "फोटो"]);
  });

  it("reads only known filters from the address", () => {
    expect(readFilters({ category: "photography", style: "nope", place: ["alibag", "panvel"], q: "  x  " }, words)).toEqual({
      q: "x",
      category: "photography",
      style: "",
      place: "alibag",
    });
    expect(readFilters({ place: "constructor" }, words).place).toBe("");
  });

  it("writes filters back into a link", () => {
    expect(filterHref("/discover", NO_FILTERS)).toBe("/discover");
    expect(filterHref("/discover", { ...NO_FILTERS, style: "candid" }, { place: "alibag" })).toBe(
      "/discover?style=candid&place=alibag",
    );
    expect(filterHref("/discover", { ...NO_FILTERS, style: "candid" }, { style: "" })).toBe("/discover");
    expect(creatorHref({ areaSlug: null, slug: "x" })).toBe("/creators/raigad/x");
  });
});
