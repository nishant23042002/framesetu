import { describe, expect, it } from "vitest";
import { SAMPLE } from "@/config/creator-studio";
import { planSave, profileFromRows } from "@/lib/creators/profile-rows";
import type { Taxonomy } from "@/lib/creators/map-application";

const tax: Taxonomy = {
  categories: [
    { id: "c1", slug: "photography" },
    { id: "c2", slug: "films-and-videography" },
  ],
  services: [
    { id: "s1", category_id: "c1", slug: "wedding-photography", name: { en: "Wedding" } },
    { id: "s2", category_id: "c1", slug: "pre-wedding-photography", name: { en: "Pre-Wedding" } },
  ],
  locations: [
    { id: "l1", slug: "roha" },
    { id: "l2", slug: "raigad" },
  ],
};

describe("saving and reopening a creator's page", () => {
  const plan = planSave(SAMPLE.profile, SAMPLE.services, SAMPLE.styles, tax, 2026, 5000);

  it("puts what has a column in the columns and the rest in the two JSON fields", () => {
    expect(plan.columns.business_name).toContain("Sahyadri");
    expect(plan.columns.experience_years).toBe(5);
    expect(plan.publicDetails.price).toEqual({ text: "5k per day", unit: "per day", quoteOnly: false });
    expect(plan.publicDetails.gear.cameras).toContain("Nikon Z6 II");
    expect(plan.privateDetails.phones[0]?.number).toBe("9000000001");
  });

  it("keeps phone numbers out of the public part", () => {
    expect(JSON.stringify(plan.publicDetails)).not.toMatch(/9000000001|9000000002/);
  });

  it("holds back services and places that are not in our lists, instead of showing them", () => {
    expect(plan.serviceIds.sort()).toEqual(["s1", "s2"]);
    expect(plan.privateDetails.pendingServices).toEqual(["Baby shower", "Wedding film"]);
    expect(plan.privateDetails.pendingAreas).toEqual(expect.arrayContaining(["Mumbai", "Pune"]));
    expect(plan.areaIds[0]).toBe("l1");
    expect(plan.fromPriceMinor).toBe(500000);
  });

  it("opens the editor with the same answers after a save", () => {
    const back = profileFromRows(
      {
        business_name: plan.columns.business_name,
        tagline: plan.columns.tagline,
        about: plan.columns.about,
        languages: plan.columns.languages,
        contact_email: plan.columns.contact_email,
        public_details: plan.publicDetails,
        private_details: plan.privateDetails,
      },
      ["photography", "films-and-videography"],
      ["Wedding", "Pre-Wedding"],
    );
    expect(back.profile.crafts.sort()).toEqual(["photography", "videography"]);
    expect(back.profile.business).toBe(SAMPLE.profile.business);
    expect(back.profile.price).toBe("5k per day");
    expect(back.profile.bases).toEqual(["Roha", "Mumbai"]);
    expect(back.profile.about.mr).toContain("लग्न");
    expect(back.profile.languages).toEqual(["Marathi", "Hindi"]);
    expect(back.services).toEqual(["Wedding", "Pre-Wedding", "Baby shower", "Wedding film"]);
    expect(back.styles).toEqual(["Candid", "Traditional"]);
  });
});
