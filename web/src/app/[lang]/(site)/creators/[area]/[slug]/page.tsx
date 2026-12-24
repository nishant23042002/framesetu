import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicProfile } from "@/components/creator/PublicProfile";
import { env } from "@/config/env";
import { site } from "@/config/site";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { headline, type Craft } from "@/config/creator-studio";
import { loadPublicCreator } from "@/lib/creators/public";
import "@/styles/studio.css";

const CRAFT: Record<string, Craft> = { photography: "photography", "films-and-videography": "videography", "beauty-and-makeup": "makeup" };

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
    <div className="cs-join wrap cs-publicpage">
      <Suspense fallback={null}>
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
      <PublicProfile c={c} now={new Date().getFullYear()} />
    </>
  );
}
