import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChipList, Creators, PageHead, Section } from "@/components/discover/parts";
import { features } from "@/config/flags";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import type { MessageKey } from "@/i18n/translator";
import { getDirectory } from "@/lib/catalog";
import { NO_FILTERS, browsablePlaces, filterHref, filterListings, filterWords } from "@/lib/catalog/filter";
import { localized } from "@/lib/catalog/home";

/** One kind of work: what can be asked for, its styles, the creators, and where they are. */
const SLUGS = ["photography", "films-and-videography", "beauty-and-makeup", "salon-and-beauty"] as const;

export function generateStaticParams() {
  return SLUGS.map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/c/[category]">): Promise<Metadata> {
  const { category } = await params;
  const { t, locale } = await getTranslator();
  const { raw } = await getDirectory();
  const row = raw.categories.find((c) => c.slug === category);
  if (!row) return { robots: { index: false } };
  const name = localized(row.name, locale);
  return {
    title: name,
    description: t(`category.sub.${category}` as MessageKey),
    alternates: { canonical: localizedPath(locale, `/c/${category}`) },
  };
}

export default function CategoryPage({ params }: PageProps<"/[lang]/c/[category]">) {
  return (
    <div className="wrap dv">
      <Suspense fallback={<div className="dv-loading" />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: { params: PageProps<"/[lang]/c/[category]">["params"] }) {
  const { category } = await params;
  if (!features.discover) notFound();
  const { t, locale } = await getTranslator();
  const { raw, listings } = await getDirectory();
  const row = raw.categories.find((c) => c.slug === category);
  if (!row) notFound();

  const path = (p: string) => localizedPath(locale, p);
  const words = filterWords(raw, locale);
  const name = words.categories[row.slug]!;
  const discover = path("/discover");
  const mine = { ...NO_FILTERS, category: row.slug };
  const found = filterListings(listings, mine, words);

  const services = raw.services.filter((s) => s.category_id === row.id).sort((a, b) => a.sort - b.sort);
  const styles = raw.styles.filter((s) => raw.categoryStyles.some((cs) => cs.category_id === row.id && cs.style_id === s.id));
  const places = browsablePlaces(raw)
    .map((l) => ({ l, count: filterListings(listings, { ...mine, place: l.slug }, words).length }))
    .filter((p) => p.count > 0);

  return (
    <>
      <PageHead
        crumbs={[{ label: t("discover.home"), href: path("/") }, { label: t("discover.all"), href: discover }, { label: name }]}
        title={name}
        sub={t(`category.sub.${row.slug}` as MessageKey)}
      />

      <div className="dv-filters">
        <div className="dv-row">
          <p id="dv-services">{t("category.services")}</p>
          <ChipList
            labelledBy="dv-services"
            chips={services.map((s) => {
              const label = localized(s.name, locale);
              return { label, href: filterHref(discover, mine, { q: label }) };
            })}
          />
        </div>
        {styles.length > 0 ? (
          <div className="dv-row">
            <p id="dv-styles">{t("category.styles")}</p>
            <ChipList
              labelledBy="dv-styles"
              chips={styles.map((s) => ({ label: words.styles[s.slug]!, href: filterHref(discover, mine, { style: s.slug }) }))}
            />
          </div>
        ) : null}
      </div>

      <div className="dv-bar">
        <h2 id="dv-results">{t("category.creators")}</h2>
        <Link className="dv-link" href={filterHref(discover, mine)}>
          {t("category.filter")}
        </Link>
      </div>
      <Creators
        listings={found}
        locale={locale}
        labelledBy="dv-results"
        empty={{ title: t("category.noneTitle"), text: t("category.noneText"), action: { href: path("/join"), label: t("category.join") } }}
      />

      {places.length > 0 ? (
        <Section title={t("category.places")}>
          <ChipList chips={places.map(({ l, count }) => ({ label: words.places[l.id]!, count, href: path(`/locations/${l.slug}`) }))} />
        </Section>
      ) : null}

      <Section title={t("category.how")}>
        <ol className="dv-steps">
          {([1, 2, 3, 4] as const).map((n) => (
            <li key={n}>
              <b aria-hidden="true">{n}</b>
              <h3>{t(`home.how.s${n}` as MessageKey)}</h3>
              <p>{t(`home.how.s${n}Text` as MessageKey)}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title={t("category.others")}>
        <ChipList
          chips={raw.categories
            .filter((c) => c.id !== row.id)
            .map((c) => ({ label: words.categories[c.slug]!, href: path(`/c/${c.slug}`) }))}
        />
      </Section>
    </>
  );
}
