import { describe, expect, it } from "vitest";
import { BLANK } from "@/config/creator-studio";
import { filledParts, pageStrength, sectionSummaries, type PageFacts } from "@/lib/creators/overview";

const empty: PageFacts = { profile: BLANK, services: [], styles: [], approved: 0, pending: 0, rejected: 0, total: 0, minItems: 8, packages: 0, hasLogo: false, emailVerified: false };
const full: PageFacts = {
  ...empty,
  profile: { ...BLANK, business: "Sahyadri Frames", crafts: ["photography"], areas: ["Alibag", "Pen"], about: { en: "About us", mr: "आमच्याबद्दल" }, since: "2019" },
  services: ["Wedding"],
  styles: ["Candid", "Traditional"],
  approved: 12,
  total: 12,
  packages: 3,
  hasLogo: true,
  emailVerified: true,
};

describe("pageStrength", () => {
  it("has nothing done on an empty page and nothing left on a full one", () => {
    expect(pageStrength(empty)).toMatchObject({ done: 0, total: 7 });
    expect(pageStrength(empty).todo[0]).toMatchObject({ key: "email" });
    expect(pageStrength(full)).toEqual({ done: 7, total: 7, todo: [] });
  });

  it("puts returned photos first and says how many more are needed", () => {
    const { todo } = pageStrength({ ...empty, rejected: 2, total: 6, emailVerified: true });
    expect(todo[0]).toMatchObject({ key: "rejected", title: "2 photos came back" });
    expect(todo.find((t) => t.key === "photos")?.title).toBe("Add 2 more photos");
  });

  it("asks for Marathi only once there is an About in English, and mentions photos in review", () => {
    const keys = (f: PageFacts) => pageStrength(f).todo.map((t) => t.key);
    expect(keys(empty)).not.toContain("marathi");
    expect(keys(empty)).toContain("email");
    expect(keys({ ...full, profile: { ...full.profile, about: { en: "About us", mr: "" } }, pending: 1 })).toEqual(["marathi", "pending"]);
  });
});

describe("sectionSummaries", () => {
  it("says what each part holds, or that it is empty", () => {
    expect(sectionSummaries(empty)).toMatchObject({ about: "Not written yet", services: "None chosen", portfolio: "No photos yet", packages: "You have not added any", links: "Not added" });
    expect(sectionSummaries(full)).toMatchObject({ about: "English and Marathi", services: "1 service, 2 styles", portfolio: "12 photos", packages: "3 packages", experience: "Since 2019, 2 areas" });
  });

  it("knows which parts have something to show", () => {
    expect(Object.values(filledParts(empty)).some(Boolean)).toBe(false);
    expect(filledParts(full)).toMatchObject({ about: true, services: true, portfolio: true, packages: true, experience: true, gear: false, courses: false, links: false });
  });

  it("names the links that will really show", () => {
    expect(sectionSummaries({ ...full, profile: { ...full.profile, instagram: "sahyadri", youtube: "nonsense" } }).links).toBe("Instagram");
  });
});
