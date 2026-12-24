import type { Profile } from "@/config/creator-studio";
import { BLANK } from "@/config/creator-studio";
import { CRAFT_CATEGORY, areaSlug, slugify } from "./application";
import { yearsSince } from "@/lib/studio-parse";
import type { Taxonomy } from "./map-application";

/**
 * Between the Creator Studio's answers (a Profile) and the database: the columns of creators, the two JSON
 * columns for what has no column yet, and the child tables (categories, services, areas). Pure, so the same
 * mapping is tested and used by the editor's Save and by the page that opens the editor.
 */

const LANG_CODE: Record<string, string> = { Marathi: "mr", Hindi: "hi", English: "en", Konkani: "kok", Gujarati: "gu" };
const CODE_LANG = Object.fromEntries(Object.entries(LANG_CODE).map(([k, v]) => [v, k]));

export type PublicDetails = {
  about: { en: string; mr: string };
  story: string;
  bases: string[];
  areas: string[];
  since: string;
  price: { text: string; unit: string; quoteOnly: boolean };
  team: string;
  gear: Profile["gear"];
  styles: string[];
  teaches: boolean;
  teachNote: string;
  courses: Profile["courses"];
  instagram: string;
  youtube: string;
  facebook: string;
};
export type PrivateDetails = {
  owner: string;
  phones: Profile["phones"];
  extras: Profile["extras"];
  /** Services and places the person typed that are not in our lists yet. Reviewed by the team, not shown. */
  pendingServices: string[];
  pendingAreas: string[];
};

export type CreatorColumns = {
  business_name: string;
  tagline: string | null;
  about: string | null;
  lang: "en" | "mr";
  experience_years: number | null;
  languages: string[];
  contact_email: string | null;
};

export type SavePlan = {
  columns: CreatorColumns;
  publicDetails: PublicDetails;
  privateDetails: PrivateDetails;
  categoryIds: string[];
  serviceIds: string[];
  /** Location ids; the first is primary. */
  areaIds: string[];
  /** Starting price in paise, applied to every service as "from", or null. */
  fromPriceMinor: number | null;
};

export function planSave(
  p: Profile,
  services: string[],
  styles: string[],
  tax: Taxonomy,
  year: number,
  amount: number | null,
): SavePlan {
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
  const pendingServices: string[] = [];
  for (const name of services) {
    const id = svcBySlug.get(slugify(name));
    if (id) serviceIds.add(id);
    else pendingServices.push(name);
  }

  const bySlug = new Map(tax.locations.map((l) => [l.slug, l.id] as const));
  const areaIds: string[] = [];
  const pendingAreas: string[] = [];
  const seen = new Set<string>();
  const add = (slug: string, label: string) => {
    const id = bySlug.get(slug);
    if (!id) return void (pendingAreas.includes(label) || pendingAreas.push(label));
    if (!seen.has(id)) {
      seen.add(id);
      areaIds.push(id);
    }
  };
  for (const b of p.bases) add(slugify(b), b);
  for (const a of p.areas) add(areaSlug(a), a.replace(/^[DT]:/, ""));

  const years = yearsSince(p.since, year);
  return {
    columns: {
      business_name: p.business.trim(),
      tagline: p.speciality ? p.speciality.slice(0, 160) : null,
      about: (p.about.en || p.about.mr || "").slice(0, 4000) || null,
      lang: !p.about.en && p.about.mr ? "mr" : "en",
      experience_years: years === null ? null : Math.min(years, 80),
      languages: p.languages.map((l) => LANG_CODE[l]).filter((x): x is string => !!x),
      contact_email: p.email || null,
    },
    publicDetails: {
      about: p.about,
      story: p.story,
      bases: p.bases,
      areas: p.areas,
      since: p.since,
      price: { text: p.price, unit: p.unit, quoteOnly: p.quoteOnly },
      team: p.team,
      gear: p.gear,
      styles,
      teaches: p.teaches,
      teachNote: p.teachNote,
      courses: p.courses,
      instagram: p.instagram,
      youtube: p.youtube,
      facebook: p.facebook,
    },
    privateDetails: { owner: p.owner, phones: p.phones, extras: p.extras, pendingServices, pendingAreas },
    categoryIds: cats.map((c) => c.id),
    serviceIds: [...serviceIds],
    areaIds,
    fromPriceMinor: amount ? amount * 100 : null,
  };
}

type Row = {
  business_name: string;
  tagline: string | null;
  about: string | null;
  languages: string[];
  contact_email: string | null;
  public_details: unknown;
  private_details: unknown;
};

/** The reverse: open the editor with what is saved. Anything missing falls back to a blank answer. */
export function profileFromRows(
  row: Row,
  categorySlugs: string[],
  serviceNames: string[],
): { profile: Profile; services: string[]; styles: string[] } {
  const pub = (row.public_details ?? {}) as Partial<PublicDetails>;
  const priv = (row.private_details ?? {}) as Partial<PrivateDetails>;
  const crafts = (Object.entries(CRAFT_CATEGORY) as [Profile["crafts"][number], string][])
    .filter(([, slug]) => categorySlugs.includes(slug))
    .map(([craft]) => craft);
  const profile: Profile = {
    ...BLANK,
    crafts,
    business: row.business_name,
    owner: priv.owner ?? "",
    email: row.contact_email ?? "",
    phones: priv.phones?.length ? priv.phones : BLANK.phones,
    bases: pub.bases ?? [],
    areas: pub.areas ?? [],
    since: pub.since ?? "",
    speciality: row.tagline ?? "",
    price: pub.price?.text ?? "",
    unit: pub.price?.unit ?? "per event",
    quoteOnly: pub.price?.quoteOnly ?? false,
    languages: row.languages.map((c) => CODE_LANG[c]).filter((x): x is string => !!x),
    about: { en: pub.about?.en ?? row.about ?? "", mr: pub.about?.mr ?? "" },
    story: pub.story ?? "",
    team: pub.team ?? "",
    instagram: pub.instagram ?? "",
    youtube: pub.youtube ?? "",
    facebook: pub.facebook ?? "",
    gear: pub.gear ?? BLANK.gear,
    teaches: pub.teaches ?? false,
    teachNote: pub.teachNote ?? "",
    courses: pub.courses ?? [],
    extras: priv.extras ?? {},
  };
  return { profile, services: [...serviceNames, ...(priv.pendingServices ?? [])], styles: pub.styles ?? [] };
}
