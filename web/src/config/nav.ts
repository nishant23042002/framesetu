import type { MessageKey } from "@/i18n/translator";
import { features, type FeatureKey, type Features } from "./flags";

/**
 * Header, phone menu, footer and tab bar links. Labels are message keys (messages/en.json).
 * `href` is a path without the locale prefix; the layout adds the prefix for non-English locales.
 * An item is visible only when its feature is on.
 */
/** Home page sections that exist only when the database has something to show (see lib/catalog/home.ts). */
export type DataSection = "feed" | "categories" | "styles" | "creators" | "locations";
export type SectionPresence = Record<DataSection, boolean>;

export type NavItem = {
  id: string;
  labelKey: MessageKey;
  href: string;
  feature: FeatureKey;
  /** The home section this link scrolls to, when that section can be empty (so the link is hidden with it). */
  section?: DataSection;
};

/** Header nav, in the order of the approved preview. "Our Story" is the sixth and longest label. */
export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: "inspiration",
    labelKey: "nav.inspiration",
    href: "/#feed",
    feature: "homeSections",
    section: "feed",
  },
  {
    id: "categories",
    labelKey: "nav.categories",
    href: "/#categories",
    feature: "homeSections",
    section: "categories",
  },
  { id: "styles", labelKey: "nav.styles", href: "/#styles", feature: "homeSections", section: "styles" },
  {
    id: "locations",
    labelKey: "nav.locations",
    href: "/#locations",
    feature: "homeSections",
    section: "locations",
  },
  { id: "trust", labelKey: "nav.trust", href: "/#trust", feature: "homeSections" },
  { id: "our-story", labelKey: "nav.ourStory", href: "/about", feature: "ourStory" },
];

export type FooterColumn = {
  id: string;
  headingKey: MessageKey;
  items: readonly NavItem[];
};

/** Footer columns from the preview. A column with no visible item is left out. */
export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    id: "discover",
    headingKey: "footer.discover",
    items: [
      { id: "f-photography", labelKey: "footer.photography", href: "/c/photography", feature: "discover" },
      { id: "f-films", labelKey: "footer.films", href: "/c/films-and-videography", feature: "discover" },
      { id: "f-beauty", labelKey: "footer.beauty", href: "/c/beauty-and-makeup", feature: "discover" },
      { id: "f-salon", labelKey: "footer.salon", href: "/c/salon-and-beauty", feature: "discover" },
    ],
  },
  {
    id: "platform",
    headingKey: "footer.platform",
    items: [
      { id: "f-our-story", labelKey: "nav.ourStory", href: "/about", feature: "ourStory" },
      { id: "f-how", labelKey: "footer.howItWorks", href: "/#how", feature: "homeSections" },
      { id: "f-trust", labelKey: "footer.trust", href: "/trust", feature: "legalPages" },
      { id: "f-join", labelKey: "footer.join", href: "/join", feature: "creatorSignup" },
      { id: "f-contact", labelKey: "footer.contact", href: "/contact", feature: "legalPages" },
    ],
  },
  {
    id: "legal",
    headingKey: "footer.legal",
    items: [
      { id: "f-terms", labelKey: "footer.terms", href: "/terms", feature: "legalPages" },
      { id: "f-privacy", labelKey: "footer.privacy", href: "/privacy", feature: "legalPages" },
      { id: "f-cookies", labelKey: "footer.cookies", href: "/cookies", feature: "legalPages" },
      { id: "f-report", labelKey: "footer.report", href: "/report", feature: "legalPages" },
    ],
  },
];

/** Phone bottom tab bar: four task tabs. "Our Story" is deliberately not here. */
export const TAB_ITEMS: readonly (NavItem & { icon: "home" | "search" | "shortlist" | "join" })[] = [
  { id: "t-home", labelKey: "tabs.home", href: "/", feature: "homeSections", icon: "home" },
  { id: "t-search", labelKey: "tabs.search", href: "/discover", feature: "discover", icon: "search" },
  {
    id: "t-shortlist",
    labelKey: "tabs.shortlist",
    href: "/#creators",
    feature: "shortlist",
    section: "creators",
    icon: "shortlist",
  },
  { id: "t-join", labelKey: "tabs.join", href: "/join", feature: "creatorSignup", icon: "join" },
];

export type DockIcon = "home" | "styles" | "search" | "shortlist" | "join";

/**
 * The phone's bottom dock. It is one step ahead of the site: a tab whose page is not built yet (its feature
 * is off) is still drawn, and stays static. Tapping a static tab scrolls to `target`, the matching section
 * of the page you are on, when that section is there, and does nothing when it is not. It never goes to a
 * page that does not exist. When the feature is switched on, the same tab becomes a normal link to `href`.
 * `target` is an element id on the home page.
 */
export const DOCK_ITEMS: readonly (NavItem & { icon: DockIcon; target: string })[] = [
  { id: "d-home", labelKey: "tabs.home", href: "/", feature: "homeSections", icon: "home", target: "top" },
  {
    id: "d-styles",
    labelKey: "nav.styles",
    href: "/#styles",
    feature: "homeSections",
    section: "styles",
    icon: "styles",
    target: "styles",
  },
  {
    id: "d-search",
    labelKey: "tabs.search",
    href: "/discover",
    feature: "discover",
    icon: "search",
    target: "top",
  },
  {
    id: "d-shortlist",
    labelKey: "tabs.shortlist",
    href: "/#creators",
    feature: "shortlist",
    section: "creators",
    icon: "shortlist",
    target: "creators",
  },
  {
    id: "d-join",
    labelKey: "tabs.join",
    href: "/join",
    feature: "creatorSignup",
    icon: "join",
    target: "join",
  },
];

/**
 * The items to show. An item needs its feature switched on and, when it scrolls to a data-driven home
 * section, that section to exist. `sections` is omitted by tests and the style guide (everything exists).
 */
export function visibleItems<T extends NavItem>(
  items: readonly T[],
  on: Features = features,
  sections?: SectionPresence,
): T[] {
  return items.filter((item) => on[item.feature] && (!item.section || !sections || sections[item.section]));
}

export function visibleColumns(on: Features = features, sections?: SectionPresence): FooterColumn[] {
  return FOOTER_COLUMNS.map((c) => ({ ...c, items: visibleItems(c.items, on, sections) })).filter(
    (c) => c.items.length > 0,
  );
}
