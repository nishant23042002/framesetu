import { aboutEn } from "./en";
import { foundersEn } from "./founders.en";
import { aboutSchema, type AboutContent } from "./schema";

/**
 * The Our Story content, checked against its Zod schema as soon as it is loaded (so a typo in a content
 * file fails the build, not a visitor). English is the only language today; add `aboutMr` and `aboutHi`
 * as `mr` and `hi` entries inside each Localized value when translations exist.
 */
export const aboutContent: AboutContent = aboutSchema.parse({
  ...aboutEn,
  founders: { ...aboutEn.founders, people: foundersEn },
});

export * from "./resolve";
export type { AboutContent, ContentLocale, Founder, ImageSlot } from "./schema";
