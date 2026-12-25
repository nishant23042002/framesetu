/**
 * The parts of a creator's public page, and the creator's say over them: which order they come in and which are
 * shown. Pure, so the same rules serve the studio, the public page and the tests.
 */
export const PAGE_SECTIONS = ["about", "services", "portfolio", "packages", "courses", "gear", "experience", "links"] as const;
export type PageSection = (typeof PAGE_SECTIONS)[number];

export type PageLayout = { order: PageSection[]; hidden: PageSection[] };

export const SECTION_NAMES: Record<PageSection, string> = {
  about: "About",
  services: "Services and styles",
  portfolio: "Portfolio",
  packages: "Packages",
  courses: "Courses",
  gear: "Gear",
  experience: "Experience and areas",
  links: "Links",
};

const known = (list: unknown): PageSection[] =>
  Array.isArray(list) ? [...new Set(list.filter((x): x is PageSection => PAGE_SECTIONS.includes(x as PageSection)))] : [];

/**
 * What the database holds, made safe to use: unknown names and repeats are dropped, and a section the saved order
 * does not mention keeps its usual place at the end, so a part added to the site later never goes missing.
 */
export function readLayout(value: unknown): PageLayout {
  const v = (value ?? {}) as { order?: unknown; hidden?: unknown };
  const saved = known(v.order);
  return { order: [...saved, ...PAGE_SECTIONS.filter((s) => !saved.includes(s))], hidden: known(v.hidden) };
}

/** The list with the item at `from` moved to `to`. Out of range leaves it as it was. */
export function moveSection<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  if (from === to || from < 0 || to < 0 || from >= next.length || to >= next.length) return next;
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
