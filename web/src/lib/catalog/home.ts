import {
  ART_KEYS,
  artForKey,
  artKeysForCreator,
  artKeyForStyle,
  hashText,
  placeArt,
} from "@/lib/art/gradients";
import type {
  CategoryTile,
  CreatorCard,
  FeedTile,
  HomeData,
  Listing,
  LocalizedName,
  PlaceTile,
  RawCatalog,
  StyleCard,
  Suggestion,
} from "./types";

/**
 * Turns the public catalog rows into the shape of the home page. Pure and tested (tests/unit/home-data.test.ts).
 *
 * Honesty rules (prompt section 9): nothing here invents a creator, rating, review, price, statistic or
 * style attribution. Names, towns, service names and prices come from the rows; a town below the
 * visibility threshold is simply absent; a price shows only when the creator gave one.
 */

export type HomeLabels = {
  /** Role by category slug ("photography" -> "Photographer"). */
  roles: Record<string, string>;
  fallbackRole: string;
  /** Short chip names by category slug ("films-and-videography" -> "Films"). */
  shortNames: Record<string, string>;
  badgeVerified: string;
  badgeListed: string;
  familyPhoto: string;
  familyBeauty: string;
};

const BEAUTY_SLUGS = new Set(["beauty-and-makeup", "salon-and-beauty"]);
const RAIGAD_SLUG = "raigad";
const NEARBY_PARENT_SLUG = "maharashtra";
const ASPECTS = ["4 / 5", "1 / 1", "3 / 4", "5 / 4", "5 / 6", "4 / 5", "1 / 1", "2 / 3"];

export function localized(name: LocalizedName | undefined, locale = "en"): string {
  if (!name) return "";
  return name[locale] ?? name.en ?? Object.values(name)[0] ?? "";
}

/** The questions both the home page and the discovery pages ask about a creator. */
function creatorTools(raw: RawCatalog, labels: HomeLabels, locale: string, photoBase = "") {
  const nm = (n: LocalizedName) => localized(n, locale);
  const categoriesSorted = [...raw.categories].sort((a, b) => a.sort - b.sort);
  const locationById = new Map(raw.locations.map((l) => [l.id, l]));
  const serviceById = new Map(raw.services.map((s) => [s.id, s]));
  const shortNameOf = (slug: string, fallback: string) => labels.shortNames[slug] ?? fallback;

  const areaSlugOf = (creatorId: string): string | null => {
    const primary = raw.creatorAreas.find((a) => a.creator_id === creatorId && a.is_primary);
    return (primary ? locationById.get(primary.location_id)?.slug : undefined) ?? null;
  };
  const townOf = (creatorId: string): string | null => {
    const areas = raw.creatorAreas.filter((a) => a.creator_id === creatorId);
    const primary = areas.find((a) => a.is_primary) ?? null;
    const loc = primary ? locationById.get(primary.location_id) : undefined;
    return loc ? nm(loc.name) : null;
  };
  const servicesOf = (creatorId: string): string[] =>
    raw.creatorServices
      .filter((cs) => cs.creator_id === creatorId)
      .map((cs) => serviceById.get(cs.service_id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .sort((a, b) => a.sort - b.sort)
      .map((s) => nm(s.name));
  const fromPriceOf = (creatorId: string): number | null => {
    const prices = raw.creatorServices
      .filter((cs) => cs.creator_id === creatorId && cs.from_price_minor !== null)
      .map((cs) => cs.from_price_minor as number);
    return prices.length ? Math.min(...prices) : null;
  };
  const categoriesOf = (creatorId: string) => {
    const ids = raw.creatorCategories.filter((cc) => cc.creator_id === creatorId).map((cc) => cc.category_id);
    return categoriesSorted.filter((c) => ids.includes(c.id));
  };
  const categoryOfCreator = (creatorId: string) => categoriesOf(creatorId)[0];
  const roleOf = (slug: string | undefined) =>
    slug ? (labels.roles[slug] ?? labels.fallbackRole) : labels.fallbackRole;
  const badgeOf = (level: "listed" | "verified") =>
    level === "verified" ? labels.badgeVerified : labels.badgeListed;
  const rank = (a: RawCatalog["creators"][number], b: RawCatalog["creators"][number]) =>
    Number(b.verification_level === "verified") - Number(a.verification_level === "verified") ||
    (a.approved_at ?? "").localeCompare(b.approved_at ?? "") ||
    a.business_name.localeCompare(b.business_name);

  /** The creator's own photos (their chosen cover first); placeholder art where there are not three. */
  const artOf = (c: RawCatalog["creators"][number]): [string, string, string] => {
    const mine = (raw.photos ?? []).filter((p) => p.creator_id === c.id);
    const cover = mine.find((p) => p.id === c.cover_item_id);
    const ordered = cover ? [cover, ...mine.filter((p) => p !== cover)] : mine;
    const keys = artKeysForCreator(c.slug);
    return [0, 1, 2].map((i) =>
      ordered[i] ? `url("${photoBase}${ordered[i]!.path}") center / cover no-repeat` : artForKey(keys[i]!),
    ) as [string, string, string];
  };

  const card = (c: RawCatalog["creators"][number], category: RawCatalog["categories"][number], number: number): CreatorCard => ({
    id: c.id,
    slug: c.slug,
    name: c.business_name,
    number,
    role: roleOf(category.slug),
    categorySlug: category.slug,
    categoryShort: shortNameOf(category.slug, nm(category.name)),
    town: townOf(c.id),
    areaSlug: areaSlugOf(c.id),
    services: servicesOf(c.id),
    verified: c.verification_level === "verified",
    badge: badgeOf(c.verification_level),
    fromPriceMinor: fromPriceOf(c.id),
    isDemo: c.is_demo,
    art: artOf(c),
  });

  return { townOf, servicesOf, categoriesOf, categoryOfCreator, roleOf, badgeOf, rank, card };
}

/** Every public creator as a card, with what the discovery pages filter and search on. */
export function buildListings(raw: RawCatalog, labels: HomeLabels, options: { locale?: string; photoBase?: string } = {}): Listing[] {
  const locale = options.locale ?? "en";
  const { categoriesOf, servicesOf, rank, card } = creatorTools(raw, labels, locale, options.photoBase);
  const parents = new Map((raw.locationTree ?? raw.locations).map((l) => [l.id, l.parent_id]));
  const withParents = (ids: string[]) => {
    const all = new Set<string>();
    for (let id of ids) {
      while (id && !all.has(id)) {
        all.add(id);
        id = parents.get(id) ?? "";
      }
    }
    return [...all];
  };

  return [...raw.creators].sort(rank).flatMap((c, i) => {
    const categories = categoriesOf(c.id);
    const first = categories[0];
    if (!first) return [];
    return [
      {
        card: card(c, first, i + 1),
        categories: categories.map((x) => x.slug),
        areaIds: withParents(raw.creatorAreas.filter((a) => a.creator_id === c.id).map((a) => a.location_id)),
        styles: c.styles ?? [],
        tagline: c.tagline ?? null,
        services: servicesOf(c.id),
      },
    ];
  });
}

export function buildHome(
  raw: RawCatalog,
  labels: HomeLabels,
  options: { isProduction: boolean; locale?: string; photoBase?: string },
): HomeData {
  const locale = options.locale ?? "en";
  const nm = (n: LocalizedName) => localized(n, locale);

  const categoriesSorted = [...raw.categories].sort((a, b) => a.sort - b.sort);
  const categoryById = new Map(categoriesSorted.map((c) => [c.id, c]));

  const shortNameOf = (slug: string, fallback: string) => labels.shortNames[slug] ?? fallback;

  // ---- categories ----
  const categories: CategoryTile[] = categoriesSorted.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: nm(c.name),
    shortName: shortNameOf(c.slug, nm(c.name)),
    services: raw.services
      .filter((s) => s.category_id === c.id)
      .sort((a, b) => a.sort - b.sort)
      .map((s) => nm(s.name)),
    art: "", // set below, once the style art is known
  }));

  // ---- styles: those with at least one visible category ----
  const stylesOut: StyleCard[] = [];
  for (const s of [...raw.styles].sort((a, b) => a.sort - b.sort)) {
    const visibleCats = raw.categoryStyles
      .filter((cs) => cs.style_id === s.id)
      .map((cs) => categoryById.get(cs.category_id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .sort((a, b) => a.sort - b.sort);
    const primary = visibleCats[0];
    if (!primary) continue;
    const family = BEAUTY_SLUGS.has(primary.slug) ? "beauty" : "photo";
    stylesOut.push({
      id: s.id,
      slug: s.slug,
      name: nm(s.name),
      chip: nm(primary.name),
      family,
      familyLabel: family === "beauty" ? labels.familyBeauty : labels.familyPhoto,
      art: artForKey(artKeyForStyle(s.slug)),
    });
  }

  // Category tiles reuse the art of a style that belongs to the category; otherwise a stable pick.
  const categoryArtKeys: Record<string, string> = {
    photography: "cinematic",
    "films-and-videography": "luxury",
    "beauty-and-makeup": "glam",
    "salon-and-beauty": "nat_mu",
  };
  for (const c of categories) {
    c.art = artForKey(categoryArtKeys[c.slug] ?? (ART_KEYS[hashText(c.slug) % ART_KEYS.length] as string));
  }

  // ---- places ----
  const raigad = raw.locations.find((l) => l.slug === RAIGAD_SLUG);
  const maharashtra = raw.locations.find((l) => l.slug === NEARBY_PARENT_SLUG);
  const places: PlaceTile[] = [];
  const addPlaces = (parentId: string | undefined, group: "raigad" | "nearby") => {
    if (!parentId) return;
    for (const l of [...raw.locations].sort((a, b) => a.sort - b.sort)) {
      if (l.parent_id !== parentId || l.slug === RAIGAD_SLUG) continue;
      places.push({ id: l.id, slug: l.slug, name: nm(l.name), group, art: placeArt(l.slug) });
    }
  };
  addPlaces(raigad?.id, "raigad");
  addPlaces(maharashtra?.id, "nearby");
  const region = raigad ? nm(raigad.name) : null;

  // ---- creators ----
  const { townOf, servicesOf, categoryOfCreator, roleOf, badgeOf, rank, card } = creatorTools(raw, labels, locale, options.photoBase);

  // Featured creators: one per visible category, verified first, then earliest approval, then name.
  // No paid placement exists. A creator who is in two categories is featured only once.
  const used = new Set<string>();
  const creators: CreatorCard[] = [];
  for (const c of categoriesSorted) {
    const inCategory = new Set(
      raw.creatorCategories.filter((cc) => cc.category_id === c.id).map((cc) => cc.creator_id),
    );
    const pick = raw.creators.filter((cr) => inCategory.has(cr.id) && !used.has(cr.id)).sort(rank)[0];
    if (!pick) continue;
    used.add(pick.id);
    creators.push(card(pick, c, creators.length + 1));
  }

  // ---- inspiration feed ----
  // Real approved work needs the photo pipeline (M3b) and its pages (M2b). Until then the feed shows
  // labelled demo tiles in development and staging, and is hidden in production.
  const feed: FeedTile[] = [];
  if (!options.isProduction) {
    const byCategory = categoriesSorted.map((c) =>
      raw.creators
        .filter((cr) =>
          raw.creatorCategories.some((cc) => cc.creator_id === cr.id && cc.category_id === c.id),
        )
        .sort(rank),
    );
    const seen = new Set<string>();
    for (let round = 0; ; round++) {
      let any = false;
      for (const list of byCategory) {
        const cr = list[round];
        if (!cr || seen.has(cr.id)) continue;
        any = true;
        seen.add(cr.id);
        const category = categoryOfCreator(cr.id);
        const service = servicesOf(cr.id)[0];
        if (!service) continue;
        const key = ART_KEYS[hashText(`${cr.slug}:${service}`) % ART_KEYS.length] as string;
        feed.push({
          id: `${cr.id}`,
          creatorId: cr.id,
          creatorName: cr.business_name,
          categorySlug: category?.slug ?? "",
          service,
          town: townOf(cr.id),
          aspect: ASPECTS[feed.length % ASPECTS.length] as string,
          art: artForKey(key),
          isDemo: cr.is_demo,
          role: roleOf(category?.slug),
          verified: cr.verification_level === "verified",
          badge: badgeOf(cr.verification_level),
        });
      }
      if (!any) break;
    }
  }

  // ---- search suggestions and popular examples (real names only) ----
  const offeredServiceIds = new Set(raw.creatorServices.map((cs) => cs.service_id));
  const suggestions: Suggestion[] = [
    ...raw.services
      .filter((s) => offeredServiceIds.has(s.id) && categoryById.has(s.category_id))
      .sort((a, b) => a.sort - b.sort)
      .map((s) => ({ group: "services" as const, label: nm(s.name) })),
    ...stylesOut.map((s) => ({ group: "styles" as const, label: s.name })),
    ...places.map((p) => ({ group: "places" as const, label: p.name })),
  ];
  // "Service in Town" only where a visible creator really offers that service in that town.
  const popular: string[] = [];
  for (const cr of creators) {
    const town = cr.town;
    const service = cr.services[0];
    if (!service) continue;
    const label = town ? `${service} in ${town}` : service;
    if (!popular.includes(label)) popular.push(label);
    if (popular.length === 3) break;
  }

  const sections = {
    feed: feed.length > 0,
    categories: categories.length > 0,
    styles: stylesOut.length > 0,
    creators: creators.length > 0,
    locations: places.length > 0,
  };

  return {
    available: raw.available,
    region,
    categories,
    styles: stylesOut,
    creators,
    feed,
    places,
    suggestions,
    popular,
    hasDemo: raw.creators.some((c) => c.is_demo),
    sections,
  };
}
