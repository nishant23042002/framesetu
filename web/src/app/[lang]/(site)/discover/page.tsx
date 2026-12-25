import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChipRow, Creators, PageHead, type Chip } from "@/components/discover/parts";
import { features } from "@/config/flags";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { getDirectory } from "@/lib/catalog";
import {
  browsablePlaces,
  filterHref,
  filterListings,
  filterWords,
  readFilters,
  type Filters,
} from "@/lib/catalog/filter";

/** Every creator, narrowed by what is written in the address: ?q=, ?category=, ?style=, ?place=. */
export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getTranslator();
  return {
    title: t("discover.title"),
    description: t("discover.metaDescription"),
    // Every filtered view is the same list, so search engines are pointed at the plain one.
    alternates: { canonical: localizedPath(locale, "/discover") },
  };
}

export default async function DiscoverPage({ searchParams }: PageProps<"/[lang]/discover">) {
  if (!features.discover) notFound();
  const { t, locale } = await getTranslator();
  return (
    <div className="wrap dv">
      <PageHead
        crumbs={[{ label: t("discover.home"), href: localizedPath(locale, "/") }, { label: t("discover.all") }]}
        title={t("discover.title")}
        sub={t("discover.sub")}
      />
      <Suspense fallback={<div className="dv-loading" />}>
        <Browse searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Browse({ searchParams }: { searchParams: PageProps<"/[lang]/discover">["searchParams"] }) {
  const search = await searchParams;
  const { t, locale } = await getTranslator();
  const { raw, listings } = await getDirectory();
  const words = filterWords(raw, locale);
  const filters = readFilters(search, words);
  const base = localizedPath(locale, "/discover");
  const found = filterListings(listings, filters, words);
  const filtered = Boolean(filters.q || filters.category || filters.style || filters.place);

  /** The choices for one question, each with how many creators it would leave. Choices that would leave none are not offered. */
  const chips = (key: "category" | "style" | "place", options: { value: string; label: string }[]): Chip[] => [
    { label: t("discover.any"), href: filterHref(base, filters, { [key]: "" }), on: !filters[key] },
    ...options.flatMap(({ value, label }) => {
      const change: Partial<Filters> = { [key]: value };
      const count = filterListings(listings, { ...filters, ...change }, words).length;
      const on = filters[key] === value;
      // Choosing the chosen one again takes it away.
      return count > 0 || on ? [{ label, count, on, href: filterHref(base, filters, on ? { [key]: "" } : change) }] : [];
    }),
  ];

  // Styles that belong to the chosen kind of work (all of them until one is chosen).
  const categoryId = raw.categories.find((c) => c.slug === filters.category)?.id;
  const styles = raw.styles.filter(
    (s) => !categoryId || raw.categoryStyles.some((cs) => cs.category_id === categoryId && cs.style_id === s.id),
  );

  return (
    <>
      <Form action={base} className="dv-search" role="search" scroll={false}>
        <label className="sr-only" htmlFor="dv-q">
          {t("discover.searchLabel")}
        </label>
        {/* The key puts the box back in step with the address after a link changes it. */}
        <input key={filters.q} id="dv-q" name="q" type="search" defaultValue={filters.q} maxLength={80} placeholder={t("discover.searchPlaceholder")} />
        {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
        {filters.style ? <input type="hidden" name="style" value={filters.style} /> : null}
        {filters.place ? <input type="hidden" name="place" value={filters.place} /> : null}
        <button type="submit">{t("discover.search")}</button>
      </Form>

      <div className="dv-filters">
        <ChipRow label={t("discover.work")} chips={chips("category", raw.categories.map((c) => ({ value: c.slug, label: words.categories[c.slug]! })))} />
        <ChipRow label={t("discover.style")} chips={chips("style", styles.map((s) => ({ value: s.slug, label: words.styles[s.slug]! })))} />
        <ChipRow label={t("discover.place")} chips={chips("place", browsablePlaces(raw).map((l) => ({ value: l.slug, label: words.places[l.id]! })))} />
      </div>

      <div className="dv-bar">
        <h2 id="dv-results" aria-live="polite">
          {found.length === 1 ? t("discover.countOne") : t("discover.count", { n: String(found.length) })}
        </h2>
        {filtered ? (
          <Link className="dv-link" href={base} scroll={false}>
            {t("discover.clear")}
          </Link>
        ) : null}
      </div>
      <Creators
        listings={found}
        locale={locale}
        labelledBy="dv-results"
        empty={{ title: t("discover.noneTitle"), text: t("discover.noneText"), action: { href: base, label: t("discover.noneAction") } }}
      />
    </>
  );
}
