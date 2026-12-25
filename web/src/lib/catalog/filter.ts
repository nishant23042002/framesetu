import { localized } from "./home";
import type { CreatorCard, Listing, RawCatalog } from "./types";

/**
 * Searching and filtering the creator lists. Pure functions: the discovery pages hand them the public
 * catalogue and the words in the address bar, so a filtered list can be shared as a link.
 */
export type Filters = { q: string; category: string; style: string; place: string };

export type FilterWords = {
  /** Category slug to its name. */
  categories: Record<string, string>;
  /** Style slug to its name. */
  styles: Record<string, string>;
  /** Place id to its name. */
  places: Record<string, string>;
  /** Place slug to its id. */
  placeIds: Record<string, string>;
};

export const NO_FILTERS: Filters = { q: "", category: "", style: "", place: "" };

export function filterWords(raw: RawCatalog, locale: string): FilterWords {
  return {
    categories: Object.fromEntries(raw.categories.map((c) => [c.slug, localized(c.name, locale)])),
    styles: Object.fromEntries(raw.styles.map((s) => [s.slug, localized(s.name, locale)])),
    places: Object.fromEntries(raw.locations.map((l) => [l.id, localized(l.name, locale)])),
    placeIds: Object.fromEntries(raw.locations.map((l) => [l.slug, l.id])),
  };
}

/** The filters in an address, with anything unknown left out (an old or mistyped link still shows a list). */
export function readFilters(
  search: Record<string, string | string[] | undefined>,
  words: FilterWords,
): Filters {
  const one = (name: string) => {
    const value = search[name];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const known = (value: string, list: Record<string, string>) => (Object.hasOwn(list, value) ? value : "");
  return {
    q: one("q").slice(0, 80),
    category: known(one("category"), words.categories),
    style: known(one("style"), words.styles),
    place: known(one("place"), words.placeIds),
  };
}

const SMALL = new Set(["a", "an", "and", "for", "in", "near", "of", "the", "with"]);

/** The words worth matching. Marks are kept, so Marathi words are not cut apart. */
export function searchWords(q: string): string[] {
  return q
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((w) => w && !SMALL.has(w));
}

/** "photographer" should find "Photography": long words are matched without their last two letters. */
const stem = (word: string) => (word.length >= 6 ? word.slice(0, -2) : word);

export function filterListings(listings: Listing[], filters: Filters, words: FilterWords): Listing[] {
  const wanted = searchWords(filters.q).map(stem);
  const style = filters.style ? words.styles[filters.style]?.toLowerCase() : "";
  const place = filters.place ? words.placeIds[filters.place] : "";
  return listings.filter((l) => {
    if (filters.category && !l.categories.includes(filters.category)) return false;
    if (style && !l.styles.some((s) => s.toLowerCase() === style)) return false;
    if (place && !l.areaIds.includes(place)) return false;
    if (wanted.length === 0) return true;
    const text = [
      l.card.name,
      l.tagline ?? "",
      ...l.services,
      ...l.styles,
      ...l.categories.map((slug) => words.categories[slug] ?? ""),
      ...l.areaIds.map((id) => words.places[id] ?? ""),
    ]
      .join(" ")
      .toLowerCase();
    return wanted.every((w) => text.includes(w));
  });
}

/** `base` with the filters written after it; `change` sets or (with "") clears some of them. */
export function filterHref(base: string, filters: Filters, change: Partial<Filters> = {}): string {
  const next = { ...filters, ...change };
  const query = new URLSearchParams();
  for (const key of ["q", "category", "style", "place"] as const) if (next[key]) query.set(key, next[key]);
  const text = query.toString();
  return text ? `${base}?${text}` : base;
}

/** A creator's page, without the language prefix. */
export function creatorHref(card: Pick<CreatorCard, "areaSlug" | "slug">): string {
  return `/creators/${card.areaSlug ?? "raigad"}/${card.slug}`;
}

/** Places a visitor can browse: a district or a town, not the country or the state around them. */
export function browsablePlaces(raw: RawCatalog) {
  return raw.locations.filter((l) => l.type !== "country" && l.type !== "state");
}
