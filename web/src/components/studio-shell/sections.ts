/** The studio's sections: five places, always all visible, each with a word under or beside its picture. */

export type NavIcon = "home" | "page" | "photos" | "enquiries" | "plan";

export type StudioSection = {
  href: string;
  label: string;
  icon: NavIcon;
  /** Other addresses that belong to this section (the editors reached from My page). */
  also?: string[];
  /** How many things here need the creator. */
  badge?: number;
};

/** Which section an address belongs to: the first one only on an exact match, the others with their sub-pages. */
export function currentSection(sections: StudioSection[], pathname: string): number {
  const path = pathname.replace(/\/$/, "") || "/";
  const at = sections.findIndex((s, i) =>
    [s.href, ...(s.also ?? [])].some((h) => (i === 0 ? path === h : path === h || path.startsWith(`${h}/`))),
  );
  return Math.max(0, at);
}
