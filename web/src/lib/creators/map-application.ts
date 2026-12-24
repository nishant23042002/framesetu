import { areaSlug, slugify, CRAFT_CATEGORY, type ApplicationInput } from "./application";
import { yearsSince } from "@/lib/studio-parse";

/**
 * Turns a creator application into the rows of a draft creator profile, using the real taxonomy (categories,
 * services, places). Anything the taxonomy does not have yet (a baby-shower service, a town we have not added)
 * is reported as "unmapped" so the reviewer sees it, rather than being dropped or invented. Pure and tested.
 */

export type Taxonomy = {
  categories: { id: string; slug: string }[];
  services: { id: string; category_id: string; slug: string; name: Record<string, string> }[];
  locations: { id: string; slug: string }[];
};

const LANG_CODE: Record<string, string> = { Marathi: "mr", Hindi: "hi", English: "en", Konkani: "kok", Gujarati: "gu" };

export type Mapped = {
  categoryIds: string[];
  serviceIds: string[];
  unmappedServices: string[];
  /** Location ids; the first is the primary one (the first base that matched). */
  areaIds: string[];
  unmappedAreas: string[];
  creator: {
    tagline: string | null;
    about: string | null;
    lang: "en" | "mr";
    experience_years: number | null;
    languages: string[];
    contact_email: string | null;
  };
};

export function mapApplication(input: ApplicationInput, tax: Taxonomy, year: number): Mapped {
  const p = input.profile;

  const wanted = new Set(p.crafts.map((c) => CRAFT_CATEGORY[c]));
  const cats = tax.categories.filter((c) => wanted.has(c.slug));
  const catIds = new Set(cats.map((c) => c.id));

  const svcBySlug = new Map<string, string>();
  for (const s of tax.services) {
    if (!catIds.has(s.category_id)) continue;
    svcBySlug.set(slugify(s.name.en ?? s.slug), s.id);
    svcBySlug.set(s.slug, s.id);
  }
  const serviceIds = new Set<string>();
  const unmappedServices: string[] = [];
  for (const name of input.services) {
    const id = svcBySlug.get(slugify(name));
    if (id) serviceIds.add(id);
    else unmappedServices.push(name);
  }

  const locBySlug = new Map(tax.locations.map((l) => [l.slug, l.id] as const));
  const areaIds: string[] = [];
  const unmappedAreas: string[] = [];
  const seen = new Set<string>();
  const add = (slug: string, label: string) => {
    const id = locBySlug.get(slug);
    if (!id) return void (unmappedAreas.includes(label) || unmappedAreas.push(label));
    if (!seen.has(id)) {
      seen.add(id);
      areaIds.push(id);
    }
  };
  // Bases first, so the first matched base becomes the primary area.
  for (const b of p.bases) add(slugify(b), b);
  for (const a of p.areas) add(areaSlug(a), a.replace(/^[DT]:/, ""));

  const years = yearsSince(p.since, year);
  return {
    categoryIds: cats.map((c) => c.id),
    serviceIds: [...serviceIds],
    unmappedServices,
    areaIds,
    unmappedAreas,
    creator: {
      tagline: p.speciality ? p.speciality.slice(0, 160) : null,
      about: (p.about.en || p.about.mr || "").slice(0, 4000) || null,
      lang: !p.about.en && p.about.mr ? "mr" : "en",
      experience_years: years === null ? null : Math.min(years, 80),
      languages: p.languages.map((l) => LANG_CODE[l]).filter((x): x is string => !!x),
      contact_email: p.email || null,
    },
  };
}
