import { describe, expect, it } from "vitest";
import { buildHome, type HomeLabels } from "@/lib/catalog/home";
import { EMPTY_CATALOG, type RawCatalog } from "@/lib/catalog/types";

const labels: HomeLabels = {
  roles: {
    photography: "Photographer",
    "films-and-videography": "Film maker",
    "beauty-and-makeup": "Makeup artist",
    "salon-and-beauty": "Salon",
  },
  fallbackRole: "Creator",
  shortNames: {
    photography: "Photography",
    "films-and-videography": "Films",
    "beauty-and-makeup": "Beauty",
    "salon-and-beauty": "Salon",
  },
  badgeVerified: "Identity and work verified",
  badgeListed: "Listed · admin-approved",
  familyPhoto: "Photography and films",
  familyBeauty: "Beauty and makeup",
};

const n = (en: string) => ({ en });

/** A small catalog shaped like the local seed: two categories, three towns, three styles. */
function fixture(): RawCatalog {
  return {
    available: true,
    categories: [
      { id: "cat-ph", slug: "photography", name: n("Photography"), sort: 1, creator_count: 3 },
      { id: "cat-be", slug: "beauty-and-makeup", name: n("Beauty and Makeup"), sort: 3, creator_count: 3 },
    ],
    locations: [
      {
        id: "l-raigad",
        parent_id: "l-mh",
        type: "region",
        slug: "raigad",
        name: n("Raigad"),
        sort: 1,
        creator_count: 6,
      },
      {
        id: "l-mh",
        parent_id: null,
        type: "state",
        slug: "maharashtra",
        name: n("Maharashtra"),
        sort: 1,
        creator_count: 6,
      },
      {
        id: "l-alibag",
        parent_id: "l-raigad",
        type: "city",
        slug: "alibag",
        name: n("Alibag"),
        sort: 1,
        creator_count: 3,
      },
      {
        id: "l-panvel",
        parent_id: "l-raigad",
        type: "city",
        slug: "panvel",
        name: n("Panvel"),
        sort: 2,
        creator_count: 3,
      },
    ],
    styles: [
      { id: "s-cin", slug: "cinematic", name: n("Cinematic"), sort: 1 },
      { id: "s-hd", slug: "hd-bridal", name: n("HD Bridal"), sort: 11 },
      { id: "s-orphan", slug: "minimal-bridal", name: n("Minimal Bridal"), sort: 14 },
    ],
    categoryStyles: [
      { category_id: "cat-ph", style_id: "s-cin" },
      { category_id: "cat-be", style_id: "s-hd" },
      { category_id: "cat-hidden", style_id: "s-orphan" },
    ],
    services: [
      { id: "sv-w", category_id: "cat-ph", slug: "wedding-photography", name: n("Wedding"), sort: 1 },
      { id: "sv-c", category_id: "cat-ph", slug: "candid-photography", name: n("Candid"), sort: 3 },
      { id: "sv-b", category_id: "cat-be", slug: "bridal-makeup", name: n("Bridal Makeup"), sort: 1 },
    ],
    creators: [
      {
        id: "c1",
        slug: "sample-creator-01",
        business_name: "Sample creator 01",
        verification_level: "listed",
        approved_at: "2026-12-01T00:00:00Z",
        is_demo: true,
      },
      {
        id: "c2",
        slug: "sample-creator-02",
        business_name: "Sample creator 02",
        verification_level: "verified",
        approved_at: "2026-12-05T00:00:00Z",
        is_demo: true,
      },
      {
        id: "c3",
        slug: "sample-creator-03",
        business_name: "Sample creator 03",
        verification_level: "verified",
        approved_at: "2026-12-02T00:00:00Z",
        is_demo: true,
      },
      {
        id: "c4",
        slug: "sample-creator-04",
        business_name: "Sample creator 04",
        verification_level: "listed",
        approved_at: "2026-12-03T00:00:00Z",
        is_demo: true,
      },
    ],
    creatorCategories: [
      { creator_id: "c1", category_id: "cat-ph" },
      { creator_id: "c2", category_id: "cat-ph" },
      { creator_id: "c3", category_id: "cat-ph" },
      { creator_id: "c4", category_id: "cat-be" },
    ],
    creatorServices: [
      { creator_id: "c1", service_id: "sv-w", from_price_minor: null },
      { creator_id: "c2", service_id: "sv-c", from_price_minor: 2500000 },
      { creator_id: "c2", service_id: "sv-w", from_price_minor: 4000000 },
      { creator_id: "c3", service_id: "sv-w", from_price_minor: null },
      { creator_id: "c4", service_id: "sv-b", from_price_minor: null },
    ],
    creatorAreas: [
      { creator_id: "c1", location_id: "l-alibag", is_primary: true },
      { creator_id: "c2", location_id: "l-pen-hidden", is_primary: true },
      { creator_id: "c3", location_id: "l-panvel", is_primary: true },
      { creator_id: "c4", location_id: "l-alibag", is_primary: true },
    ],
    portfolioItemCount: 0,
  };
}

describe("home data", () => {
  it("features one creator per visible category: verified first, then earliest approval", () => {
    const home = buildHome(fixture(), labels, { isProduction: false });
    expect(home.creators.map((c) => [c.categorySlug, c.name])).toEqual([
      ["photography", "Sample creator 03"], // verified, approved earlier than 02
      ["beauty-and-makeup", "Sample creator 04"],
    ]);
    expect(home.creators[0]?.role).toBe("Photographer");
    expect(home.creators[0]?.number).toBe(1);
  });

  it("shows a town only when its place is visible, and a price only when the creator gave one", () => {
    const home = buildHome(fixture(), labels, { isProduction: false });
    const byName = Object.fromEntries(home.creators.map((c) => [c.name, c]));
    expect(byName["Sample creator 03"]?.town).toBe("Panvel");
    expect(byName["Sample creator 03"]?.fromPriceMinor).toBeNull();
    // creator 02 is in a place the public view hides: no town, never a made-up one
    const f = fixture();
    f.creators = f.creators.filter((c) => c.id !== "c3"); // so 02 becomes the featured photographer
    const home2 = buildHome(f, labels, { isProduction: false });
    const two = home2.creators.find((c) => c.name === "Sample creator 02");
    expect(two?.town).toBeNull();
    expect(two?.fromPriceMinor).toBe(2500000);
    expect(two?.services).toEqual(["Wedding", "Candid"]);
  });

  it("uses real service names for tiles and never invents a style, review or rating", () => {
    const home = buildHome(fixture(), labels, { isProduction: false });
    const serviceNames = new Set(["Wedding", "Candid", "Bridal Makeup"]);
    expect(home.feed.length).toBe(4);
    for (const tile of home.feed) expect(serviceNames.has(tile.service)).toBe(true);
    const json = JSON.stringify(home);
    expect(json).not.toMatch(/rating|review|stars/i);
  });

  it("hides the feed in production, and keeps demo labels on demo creators", () => {
    const prod = buildHome(fixture(), labels, { isProduction: true });
    expect(prod.feed).toEqual([]);
    expect(prod.sections.feed).toBe(false);
    const dev = buildHome(fixture(), labels, { isProduction: false });
    expect(dev.sections.feed).toBe(true);
    expect(dev.feed.every((t) => t.isDemo)).toBe(true);
    expect(dev.hasDemo).toBe(true);
  });

  it("keeps styles whose category is visible, with the primary category as the chip", () => {
    const home = buildHome(fixture(), labels, { isProduction: false });
    expect(home.styles.map((s) => [s.name, s.chip, s.family])).toEqual([
      ["Cinematic", "Photography", "photo"],
      ["HD Bridal", "Beauty and Makeup", "beauty"],
    ]);
  });

  it("lists the visible places of Raigad, and no Nearby places when none pass the threshold", () => {
    const home = buildHome(fixture(), labels, { isProduction: false });
    expect(home.places.map((p) => [p.name, p.group])).toEqual([
      ["Alibag", "raigad"],
      ["Panvel", "raigad"],
    ]);
    expect(home.region).toBe("Raigad");
  });

  it("renders empty, without failing, when there is no database", () => {
    const home = buildHome(EMPTY_CATALOG, labels, { isProduction: false });
    expect(home.available).toBe(false);
    expect(home.creators).toEqual([]);
    expect(home.styles).toEqual([]);
    expect(home.places).toEqual([]);
    expect(home.region).toBeNull();
    expect(Object.values(home.sections).every((v) => v === false)).toBe(true);
  });

  it("builds popular searches only from services real creators offer", () => {
    const home = buildHome(fixture(), labels, { isProduction: false });
    expect(home.popular).toEqual(["Wedding in Panvel", "Bridal Makeup in Alibag"]);
  });
});
