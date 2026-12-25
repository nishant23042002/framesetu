import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicProfile, type ProfileLinks } from "@/components/creator/PublicProfile";
import { reportLabels } from "@/components/creator/report-labels";
import { env } from "@/config/env";
import { features } from "@/config/flags";
import { site } from "@/config/site";
import { localizedPath } from "@/i18n/config";
import { getLocale, getTranslator } from "@/i18n/messages";
import { headline, type Craft } from "@/config/creator-studio";
import { loadPublicCreator, type PublicCreator } from "@/lib/creators/public";
import { getDirectory } from "@/lib/catalog";
import { localized } from "@/lib/catalog/home";

const CRAFT: Record<string, Craft> = { photography: "photography", "films-and-videography": "videography", "beauty-and-makeup": "makeup", "salon-and-beauty": "salon" };

export async function generateMetadata({ params }: PageProps<"/[lang]/creators/[area]/[slug]">): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const locale = await getLocale();
  const c = await loadPublicCreator(slug);
  if (!c) return { title: "Creator not found", robots: { index: false } };
  const what = headline(c.categories.map((x) => CRAFT[x.slug]).filter((x): x is Craft => !!x));
  const where = (c.details.bases ?? []).join(" and ") || "Raigad";
  const description = c.tagline ?? `${what} in ${where}. See their work and send an enquiry on ${site.name}.`;
  const url = localizedPath(locale, `/creators/${c.areaSlug}/${c.slug}`);
  return {
    title: `${c.name} | ${what} in ${where}`,
    description,
    alternates: { canonical: url },
    openGraph: { title: c.name, description, url, type: "profile" },
    // Placeholder profiles are never listed by search engines.
    robots: c.isDemo ? { index: false, follow: false } : undefined,
  };
}

export default function CreatorPage({ params }: PageProps<"/[lang]/creators/[area]/[slug]">) {
  return (
    <div className="wrap pg-page">
      <Suspense fallback={<div className="pg-loading" />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: { params: PageProps<"/[lang]/creators/[area]/[slug]">["params"] }) {
  await connection();
  const { area, slug } = await params;
  const locale = await getLocale();
  const c = await loadPublicCreator(slug);
  if (!c) notFound();
  // The slug decides the page; a wrong or old area in the address goes to the right one.
  if (area !== c.areaSlug) redirect(localizedPath(locale, `/creators/${c.areaSlug}/${c.slug}`));

  const what = headline(c.categories.map((x) => CRAFT[x.slug]).filter((x): x is Craft => !!x));
  const { t } = await getTranslator(locale);
  const report = reportLabels(t);
  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: c.name,
    description: c.tagline ?? undefined,
    url: `${env.NEXT_PUBLIC_SITE_URL}${localizedPath(locale, `/creators/${c.areaSlug}/${c.slug}`)}`,
    areaServed: (c.details.bases ?? []).concat(c.areas.map((a) => a.name)),
    knowsAbout: c.services.map((s) => s.name),
    slogan: what,
  };
  return (
    <>
      {!c.isDemo ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      ) : null}
      <PublicProfile c={c} now={new Date().getFullYear()} report={report} {...await around(c, locale)} />
    </>
  );
}

/**
 * What the page points to: the pages for the places, styles and category it names, and creators like this one
 * (same kind of work, the same area first). Links appear only when the pages behind them exist.
 */
async function around(c: PublicCreator, locale: Awaited<ReturnType<typeof getLocale>>) {
  const { raw, listings } = await getDirectory();
  const to = (path: string) => localizedPath(locale, path);
  const links: ProfileLinks = { place: {}, style: {}, self: to(`/creators/${c.areaSlug}/${c.slug}`), category: null };
  const category = c.categories[0];
  if (features.discover) {
    for (const l of raw.locations) links.place[localized(l.name, "en")] = to(`/locations/${l.slug}`);
    for (const s of raw.styles) links.style[localized(s.name, "en")] = to(`/discover?style=${s.slug}`);
    if (category) links.category = { href: to(`/c/${category.slug}`), name: category.name };
  }
  const near = (areaSlug: string | null) => (areaSlug === c.areaSlug ? 1 : 0);
  const similar = listings
    .filter((l) => l.card.id !== c.id && category && l.categories.includes(category.slug))
    .sort((a, b) => near(b.card.areaSlug) - near(a.card.areaSlug))
    .slice(0, 4)
    .map((l) => l.card);
  return { links, similar, creatorBase: to("/creators") };
}
