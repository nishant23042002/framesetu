import { describe, expect, it } from "vitest";
import {
  guessUnit,
  handle,
  isAllLower,
  looksLikePhone,
  mobile10,
  parseAmount,
  splitTags,
  titleCase,
  yearsSince,
} from "@/lib/studio-parse";

describe("what creators really typed", () => {
  it("reads prices written the way people write them", () => {
    expect(parseAmount("30k")).toBe(30000);
    expect(parseAmount("30,000 /-")).toBe(30000);
    expect(parseAmount("Rs 5,000 par day")).toBe(5000);
    expect(parseAmount("5k per day")).toBe(5000);
    expect(parseAmount("1.5 lakh")).toBe(150000);
    expect(parseAmount("contact me")).toBeNull();
  });

  it("notices a price unit when the creator wrote one", () => {
    expect(guessUnit("5k per day")).toBe("per day");
    expect(guessUnit("5,000 par day")).toBe("per day");
    expect(guessUnit("30,000")).toBeNull();
  });

  it("turns a starting year into years of experience, never negative", () => {
    expect(yearsSince("2018", 2026)).toBe(8);
    expect(yearsSince("2030", 2026)).toBeNull();
    expect(yearsSince("abc", 2026)).toBeNull();
  });

  it("recognises a mobile number and catches one typed in a name field", () => {
    expect(mobile10("+91 91469 77528")).toBe("9146977528");
    expect(mobile10("12345")).toBeNull();
    expect(looksLikePhone("7738764249")).toBe(true);
    expect(looksLikePhone("Jay Satve")).toBe(false);
  });

  it("tidies capital letters but leaves Marathi alone", () => {
    expect(isAllLower("rohacha photographer")).toBe(true);
    expect(titleCase("rohacha photographer")).toBe("Rohacha Photographer");
    expect(titleCase("श्रुती खांडेकर")).toBe("श्रुती खांडेकर");
  });

  it("splits a gear list written with slashes or commas", () => {
    expect(splitTags("Sony A7R5 / Sigma 35mm 1.4 / 85mm Gmaster")).toEqual(["Sony A7R5", "Sigma 35mm 1.4", "85mm Gmaster"]);
    expect(splitTags("godox ad200, godox v1 flash")).toEqual(["godox ad200", "godox v1 flash"]);
  });

  it("reads an Instagram handle pasted as a link or with an at sign", () => {
    expect(handle("@aditya_photowala")).toBe("aditya_photowala");
    expect(handle("https://www.instagram.com/cinecapture_by_jay/")).toBe("cinecapture_by_jay");
  });
});
