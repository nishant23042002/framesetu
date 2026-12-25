import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { features, allFeaturesOn } from "@/config/flags";
import {
  FOOTER_COLUMNS,
  NAV_ITEMS,
  DOCK_ITEMS,
  visibleColumns,
  visibleItems,
  type NavItem,
} from "@/config/nav";
import { createTranslator, englishMessages } from "@/i18n/translator";

/** Every page the app has, as addresses without the language: ["/", "/dev/styleguide", ...]. */
function builtPaths(): Set<string> {
  const root = join(__dirname, "..", "..", "src", "app", "[lang]");
  const found = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/^page\.(tsx|ts|jsx|js|mdx)$/.test(entry.name)) {
        const segments = relative(root, dir)
          .split(/[\\/]/)
          .filter((s) => s && !/^\(.*\)$/.test(s)); // route groups do not appear in the address
        found.add("/" + segments.join("/"));
      }
    }
  };
  walk(root);
  return found;
}

/** Footer links to one category use the category page, whose address has a variable part. */
function pageFor(path: string): string {
  return path.replace(/^\/c\/[^/]+$/, "/c/[category]");
}

function pathOf(href: string): string {
  const cut = href.search(/[?#]/);
  return cut === -1 ? href : href.slice(0, cut) || "/";
}

const allItems: NavItem[] = [...NAV_ITEMS, ...FOOTER_COLUMNS.flatMap((c) => c.items), ...DOCK_ITEMS];

describe("links never point at a page that does not exist", () => {
  const pages = builtPaths();

  it("finds the pages that exist today", () => {
    expect(pages.has("/")).toBe(true);
    expect(pages.has("/dev/styleguide")).toBe(true);
    // M1b: the sign-in page and the developer code inbox exist, but no menu links to them.
    expect(pages.has("/sign-in")).toBe(true);
    expect(pages.has("/dev/outbox")).toBe(true);
    expect(pages.has("/about")).toBe(true);
    // The Join as a Creator application and the admin review queue.
    expect(pages.has("/join")).toBe(true);
    expect(pages.has("/discover")).toBe(true);
    expect(pages.has("/c/[category]")).toBe(true);
    expect(pages.has("/locations/[slug]")).toBe(true);
    expect(pages.has("/admin/applications")).toBe(true);
  });

  it("shows only links whose page exists, with the switches as they are now", () => {
    const shown = [
      ...visibleItems(NAV_ITEMS, features),
      ...visibleColumns(features).flatMap((c) => c.items),
      ...visibleItems(DOCK_ITEMS, features),
    ];
    for (const item of shown) {
      expect(pages.has(pageFor(pathOf(item.href))), `${item.id} -> ${item.href} has no page`).toBe(true);
    }
  });

  it("enables the home, browsing, help and legal pages, and the Join as a Creator application", () => {
    expect(features).toEqual({
      homeSections: true,
      ourStory: true,
      shortlist: true,
      discover: true,
      creatorSignup: true,
      enquiries: false,
      legalPages: true,
    });
  });
});

describe("navigation data", () => {
  const t = createTranslator(englishMessages);

  it("has a message for every label and heading", () => {
    for (const item of allItems) expect(() => t(item.labelKey), item.id).not.toThrow();
    for (const column of FOOTER_COLUMNS) expect(() => t(column.headingKey), column.id).not.toThrow();
  });

  it("keeps the header order of the approved preview, with Our Story last", () => {
    expect(NAV_ITEMS.map((i) => i.id)).toEqual([
      "inspiration",
      "categories",
      "styles",
      "locations",
      "trust",
      "our-story",
    ]);
  });

  it("keeps Our Story out of the phone tab bar", () => {
    expect(DOCK_ITEMS.some((i) => i.id.includes("story"))).toBe(false);
  });

  it("drops a footer column when none of its links are visible", () => {
    expect(visibleColumns(features).length).toBeGreaterThan(0);
    expect(visibleColumns(allFeaturesOn)).toHaveLength(FOOTER_COLUMNS.length);
  });
});
