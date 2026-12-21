import type { AboutContent, ContentLocale, Founder, ImageSlot, Localized } from "./schema";

/**
 * Turns the locale-keyed content into plain strings for one language. A missing translation falls back to
 * English and is reported through `fellBack`, so the page can mark that text lang="en".
 */
export type ResolvedSlot = Omit<ImageSlot, "alt"> & { alt?: string };

export type ResolvedFounder = {
  slug: string;
  order: number;
  name: string;
  roleTitle: string;
  roleFocus?: string;
  intro: string;
  bio?: string[];
  photo: ResolvedSlot;
  links?: { type: "linkedin" | "instagram" | "website"; url: string }[];
  approved: boolean;
};

export type ResolvedAbout = {
  /** True when some text was not available in the language and English was used. */
  fellBack: boolean;
  seo: { title: string; description: string };
  story: { label: string; headline: string; subline: string; paragraphs: string[]; background: ResolvedSlot };
  beginning: { label: string; headline: string; paragraphs: string[]; candid: ResolvedSlot };
  vision: {
    label: string;
    headline: string;
    paragraphs: string[];
    points: { title: string; text: string }[];
  };
  founders: {
    label: string;
    headline: string;
    subline: string;
    closingLine: string;
    groupPhoto: ResolvedSlot;
    people: ResolvedFounder[];
  };
  beliefs: { headline: string; items: { title: string; text: string }[] };
};

export function resolveAbout(content: AboutContent, locale: ContentLocale): ResolvedAbout {
  let fellBack = false;
  const pick = <T>(value: Localized<T>): T => {
    const own = value[locale];
    if (own !== undefined) return own;
    if (locale !== "en") fellBack = true;
    return value.en;
  };
  const slot = (s: ImageSlot): ResolvedSlot => ({ ...s, alt: s.alt ? pick(s.alt) : undefined });
  const founder = (f: Founder): ResolvedFounder => ({
    slug: f.slug,
    order: f.order,
    name: f.name,
    roleTitle: pick(f.roleTitle),
    roleFocus: f.roleFocus ? pick(f.roleFocus) : undefined,
    intro: pick(f.intro),
    bio: f.bio ? pick(f.bio) : undefined,
    photo: slot(f.photo),
    links: f.links,
    approved: f.approved,
  });

  const resolved: ResolvedAbout = {
    fellBack: false,
    seo: { title: pick(content.seo.title), description: pick(content.seo.description) },
    story: {
      label: pick(content.story.label),
      headline: pick(content.story.headline),
      subline: pick(content.story.subline),
      paragraphs: pick(content.story.paragraphs),
      background: slot(content.story.background),
    },
    beginning: {
      label: pick(content.beginning.label),
      headline: pick(content.beginning.headline),
      paragraphs: pick(content.beginning.paragraphs),
      candid: slot(content.beginning.candid),
    },
    vision: {
      label: pick(content.vision.label),
      headline: pick(content.vision.headline),
      paragraphs: pick(content.vision.paragraphs),
      points: content.vision.points.map((p) => ({ title: pick(p.title), text: pick(p.text) })),
    },
    founders: {
      label: pick(content.founders.label),
      headline: pick(content.founders.headline),
      subline: pick(content.founders.subline),
      closingLine: pick(content.founders.closingLine),
      groupPhoto: slot(content.founders.groupPhoto),
      people: [...content.founders.people].sort((a, b) => a.order - b.order).map(founder),
    },
    beliefs: {
      headline: pick(content.beliefs.headline),
      items: content.beliefs.items.map((i) => ({ title: pick(i.title), text: pick(i.text) })),
    },
  };
  resolved.fellBack = fellBack;
  return resolved;
}

/** Production shows only approved founders; development and staging show the rest, labelled. */
export function visibleFounders(people: ResolvedFounder[], isProduction: boolean): ResolvedFounder[] {
  return isProduction ? people.filter((p) => p.approved) : people;
}

/** "Vijay More" -> "VM". Used for the initials tile while a portrait is a placeholder. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = words[0] as string;
  const last = words[words.length - 1] as string;
  return (first.charAt(0) + (words.length > 1 ? last.charAt(0) : "")).toUpperCase();
}

/** Splits "Bringing Stories *Together.*" into plain and italic parts. */
export function splitEmphasis(text: string): { text: string; em: boolean }[] {
  return text
    .split("*")
    .map((part, i) => ({ text: part, em: i % 2 === 1 }))
    .filter((p) => p.text.length > 0);
}

/** The text without the asterisks (for titles, JSON-LD and the copy test). */
export function plain(text: string): string {
  return text.replaceAll("*", "");
}
