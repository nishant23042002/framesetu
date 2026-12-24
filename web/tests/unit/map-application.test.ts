import { describe, expect, it } from "vitest";
import { SAMPLE } from "@/config/creator-studio";
import { applicationSchema } from "@/lib/creators/application";
import { mapApplication, type Taxonomy } from "@/lib/creators/map-application";

const tax: Taxonomy = {
  categories: [
    { id: "c1", slug: "photography" },
    { id: "c2", slug: "films-and-videography" },
    { id: "c3", slug: "beauty-and-makeup" },
  ],
  services: [
    { id: "s1", category_id: "c1", slug: "wedding-photography", name: { en: "Wedding" } },
    { id: "s2", category_id: "c1", slug: "pre-wedding-photography", name: { en: "Pre-Wedding" } },
    { id: "s3", category_id: "c2", slug: "wedding-cinematic-films", name: { en: "Wedding Cinematic Films" } },
    { id: "s4", category_id: "c3", slug: "bridal-makeup", name: { en: "Bridal Makeup" } },
  ],
  locations: [
    { id: "l1", slug: "roha" },
    { id: "l2", slug: "raigad" },
    { id: "l3", slug: "mumbai" },
  ],
};

const input = () =>
  applicationSchema.parse({
    profile: SAMPLE.profile,
    services: SAMPLE.services,
    styles: SAMPLE.styles,
    workLinks: [],
    note: "",
    consents: { ownWork: true, display: true, terms: true },
  });

describe("mapping an application onto the taxonomy", () => {
  const m = mapApplication(input(), tax, 2026);

  it("takes the categories for the crafts, and only those", () => {
    expect(m.categoryIds.sort()).toEqual(["c1", "c2"]);
  });

  it("matches services by name and reports the rest instead of dropping them", () => {
    expect(m.serviceIds.sort()).toEqual(["s1", "s2"]);
    expect(m.unmappedServices).toEqual(["Baby shower", "Wedding film"]);
  });

  it("puts the first matched base first, and lists places we do not have", () => {
    expect(m.areaIds[0]).toBe("l1");
    expect(m.areaIds).toEqual(expect.arrayContaining(["l1", "l2", "l3"]));
    expect(m.unmappedAreas).toEqual(expect.arrayContaining(["Navi Mumbai", "Pune", "Chiplun"]));
  });

  it("fills the profile fields from the answers", () => {
    expect(m.creator.experience_years).toBe(5);
    expect(m.creator.languages).toEqual(["mr", "hi"]);
    expect(m.creator.lang).toBe("en");
    expect(m.creator.tagline).toContain("Candid");
  });
});
