/**
 * What the home page needs from the database, in two steps:
 *   RawCatalog  the rows exactly as the public views and public taxonomy tables return them;
 *   HomeData    the page's own shape, built by buildHome() (pure, tested).
 * Both are plain objects so they can pass through "use cache".
 */

/** A translatable name as stored in the database: { en: "Wedding", mr: "..." }. */
export type LocalizedName = Record<string, string>;

export type RawCatalog = {
  /** False when the Supabase variables are not set: the data sections then render empty. */
  available: boolean;
  categories: { id: string; slug: string; name: LocalizedName; sort: number; creator_count: number }[];
  locations: {
    id: string;
    parent_id: string | null;
    type: string;
    slug: string;
    name: LocalizedName;
    sort: number;
    creator_count: number;
  }[];
  styles: { id: string; slug: string; name: LocalizedName; sort: number }[];
  categoryStyles: { category_id: string; style_id: string }[];
  services: { id: string; category_id: string; slug: string; name: LocalizedName; sort: number }[];
  creators: {
    id: string;
    slug: string;
    business_name: string;
    verification_level: "listed" | "verified";
    approved_at: string | null;
    is_demo: boolean;
    /** The photo the creator chose for the top of their page. */
    cover_item_id?: string | null;
    /** The style names the creator chose, and their one-line speciality. */
    styles?: string[];
    tagline?: string | null;
  }[];
  creatorCategories: { creator_id: string; category_id: string }[];
  creatorServices: { creator_id: string; service_id: string; from_price_minor: number | null }[];
  creatorAreas: { creator_id: string; location_id: string; is_primary: boolean }[];
  /** Number of approved portfolio items. */
  portfolioItemCount: number;
  /** Approved photos (not videos) with a website copy, in each creator's own order. */
  photos?: { id: string; creator_id: string; path: string }[];
  /** Every place's parent, so a district page also counts the small towns inside it. */
  locationTree?: { id: string; parent_id: string | null }[];
};

export const EMPTY_CATALOG: RawCatalog = {
  available: false,
  categories: [],
  locations: [],
  styles: [],
  categoryStyles: [],
  services: [],
  creators: [],
  creatorCategories: [],
  creatorServices: [],
  creatorAreas: [],
  portfolioItemCount: 0,
};

export type CategoryTile = {
  id: string;
  slug: string;
  name: string;
  /** Short label for chips: "Photography", "Films", "Beauty", "Salon". */
  shortName: string;
  /** Real service names of this category, in order. */
  services: string[];
  art: string;
};

export type StyleCard = {
  id: string;
  slug: string;
  name: string;
  /** The style's primary category name, or its family label when that category is hidden. */
  chip: string;
  family: "photo" | "beauty";
  familyLabel: string;
  art: string;
};

export type CreatorCard = {
  id: string;
  slug: string;
  name: string;
  /** "N° 01" is shown from this number. */
  number: number;
  role: string;
  categorySlug: string;
  categoryShort: string;
  /** Visible town name, or null when the town is below the visibility threshold. */
  town: string | null;
  /** The primary place's address part ("alibag"), for the profile address; null when the town is hidden. */
  areaSlug: string | null;
  /** Real service names this creator offers (at most two are shown). */
  services: string[];
  verified: boolean;
  badge: string;
  /** Lowest "from" price in paise, only when the creator gave one. */
  fromPriceMinor: number | null;
  isDemo: boolean;
  art: [string, string, string];
};

export type FeedTile = {
  id: string;
  creatorId: string;
  creatorName: string;
  categorySlug: string;
  /** A real service name, never an invented style. */
  service: string;
  town: string | null;
  aspect: string;
  art: string;
  isDemo: boolean;
  role: string;
  verified: boolean;
  badge: string;
};

export type PlaceTile = {
  id: string;
  slug: string;
  name: string;
  group: "raigad" | "nearby";
  art: string;
};

export type Suggestion = { group: "services" | "styles" | "places"; label: string };

export type HomeData = {
  available: boolean;
  /** The visible region's name (for example "Raigad"), or null. */
  region: string | null;
  categories: CategoryTile[];
  styles: StyleCard[];
  creators: CreatorCard[];
  feed: FeedTile[];
  places: PlaceTile[];
  suggestions: Suggestion[];
  popular: string[];
  hasDemo: boolean;
  /** Which home sections have content, by anchor: feed, categories, styles, creators, locations. */
  sections: Record<"feed" | "categories" | "styles" | "creators" | "locations", boolean>;
};

/** A creator in a list: the card, and what the discovery pages filter and search on. */
export type Listing = {
  card: CreatorCard;
  categories: string[];
  /** The places they work in, with every place those sit inside. */
  areaIds: string[];
  styles: string[];
  tagline: string | null;
  services: string[];
};
