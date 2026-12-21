import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { defaultLocale, isLocale, localizedPath } from "@/i18n/config";
import { createTranslator, englishMessages } from "@/i18n/translator";
import { descriptorLine, site } from "@/config/site";

describe("locale paths", () => {
  it("leaves English without a prefix", () => {
    expect(localizedPath("en", "/")).toBe("/");
    expect(localizedPath("en", "/about")).toBe("/about");
    expect(localizedPath("en", "/#feed")).toBe("/#feed");
  });

  it("knows only the shipped languages", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("mr")).toBe(false); // Phase 3
    expect(isLocale(undefined)).toBe(false);
    expect(defaultLocale).toBe("en");
  });
});

describe("translator", () => {
  const t = createTranslator(englishMessages);

  it("finds messages by dotted key", () => {
    expect(t("nav.ourStory")).toBe("Our Story");
  });

  it("fails loudly on a missing key instead of showing nothing", () => {
    // @ts-expect-error a key that does not exist is a type error too
    expect(() => t("nav.nope")).toThrow("Missing message: nav.nope");
  });

  it("fills in variables", () => {
    const withVars = createTranslator({
      ...englishMessages,
      nav: { ...englishMessages.nav, ourStory: "Hi {name}" },
    });
    expect(withVars("nav.ourStory", { name: "Asha" })).toBe("Hi Asha");
  });

  it("keeps the brand words in one place", () => {
    expect(englishMessages.home.eyebrow).toBe(descriptorLine);
    // the tagline sits in the footer; the home headline is the preview's "Find the artist behind the look."
    expect(site.tagline).toBe("Every Moment Deserves Its Frame.");
  });
});

describe("messages file", () => {
  it("uses the brand name in capitals wherever it appears", () => {
    const raw = readFileSync(join(__dirname, "..", "..", "messages", "en.json"), "utf8");
    expect(raw).not.toMatch(/framesetu|FrameSetu/);
  });
});
