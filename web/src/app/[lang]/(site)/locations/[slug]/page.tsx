import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChipList, Creators, PageHead, Section } from "@/components/discover/parts";
import type { Crumb } from "@/components/layout/Crumbs";
import { features } from "@/config/flags";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { getDirectory } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog/fetch";
import { NO_FILTERS, browsablePlaces, filterHref, filterListings, filterWords } from "@/lib/catalog/filter";
import { localized } from "@/lib/catalog/home";

/** One town or district: who works there, by kind of work, and the places around it. */
export async function generateStaticParams() {
  const slugs = browsablePlaces(await getCatalog()).map((l) => ({ slug: l.slug }));
  // The build needs at least one address to check, even with no database.
  return slugs.length > 0 ? slugs : [{ slug: "raigad" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/locations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { t, locale } = await getTranslator();
  const { raw } = await getDirectory();
  const place = browsablePlaces(raw).find((l) => l.slug === slug);
  if (!place) return { robots: { index: false } };
  const name = localized(place.name, locale);
  return {
    title: t("place.title", { name }),
    description: t("place.metaDescription", { name }),
    alternates: { canonical: localizedPath(locale, `/locations/${slug}`) },
  };
}

export default function PlacePage({ params }: PageProps<"/[lang]/locations/[slug]">) {
  return (
    <div className="wrap dv">
      <Suspense fallback={<div className="dv-loading" />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: { params: PageProps<"/[lang]/locations/[slug]">["params"] }) {
  const { slug } = await params;
  if (!features.discover) notFound();
  const { t, locale } = await getTranslator();
  const { raw, listings } = await getDirectory();
  const places = browsablePlaces(raw);
  const place = places.find((l) => l.slug === slug);
  if (!place) notFound();

  const path = (p: string) => localizedPath(locale, p);
  const words = filterWords(raw, locale);
  const name = words.places[place.id]!;
  const discover = path("/discover");
  const mine = { ...NO_FILTERS, place: place.slug };
  const found = filterListings(listings, mine, words);

  // The places this one sits inside, nearest last: "All creators / Raigad / Alibag".
  const above: Crumb[] = [];
  for (let id = place.parent_id; id; id = raw.locations.find((l) => l.id === id)?.parent_id ?? null) {
    const parent = places.find((l) => l.id === id);
    if (parent) above.unshift({ label: words.places[parent.id]!, href: path(`/locations/${parent.slug}`) });
  }

  return (
    <>
      <PageHead
        crumbs={[{ label: t("discover.home"), href: path("/") }, { label: t("discover.all"), href: discover }, ...above, { label: name }]}
        title={t("place.title", { name })}
        sub={
          found.length === 0
            ? t("place.subNone", { name })
            : found.length === 1
              ? t("place.subOne", { name })
              : t("place.sub", { n: String(found.length), name })
        }
      />

      <div className="dv-filters">
        <div className="dv-row">
          <p id="dv-work">{t("place.work")}</p>
          <ChipList
            labelledBy="dv-work"
            chips={raw.categories.map((c) => {
              const count = filterListings(listings, { ...mine, category: c.slug }, words).length;
              return {
                label: words.categories[c.slug]!,
                count,
                href: count > 0 ? filterHref(discover, mine, { category: c.slug }) : null,
              };
            })}
          />
        </div>
      </div>

      <div className="dv-bar">
        <h2 id="dv-results">{t("place.creators")}</h2>
        <Link className="dv-link" href={filterHref(discover, mine)}>
          {t("category.filter")}
        </Link>
      </div>
      <Creators
        listings={found}
        locale={locale}
        labelledBy="dv-results"
        empty={{ title: t("place.noneTitle"), text: t("place.noneText"), action: { href: discover, label: t("discover.noneAction") } }}
      />

      {places.length > 1 ? (
        <Section title={t("place.others")}>
          <ChipList
            chips={places
              .filter((l) => l.id !== place.id)
              .map((l) => ({ label: words.places[l.id]!, href: path(`/locations/${l.slug}`) }))}
          />
        </Section>
      ) : null}
    </>
  );
}
