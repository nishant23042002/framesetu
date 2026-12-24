import type { Metadata } from "next";
import { AboutView, type AboutLabels } from "@/components/about/AboutView";
import { env, isProduction } from "@/config/env";
import { site } from "@/config/site";
import { localizedPath } from "@/i18n/config";
import { getLocale, getTranslator } from "@/i18n/messages";
import { buildAboutJsonLd, jsonLdString } from "@/lib/about/jsonld";
import { aboutContent, resolveAbout, visibleFounders } from "@content/about";

/**
 * Our Story (route /about; the page is still "About" in code). Layout A. All words come from
 * content/about; this file only wires them to the page, the page title and the structured data.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const about = resolveAbout(aboutContent, locale);
  const url = localizedPath(locale, "/about");
  return {
    // The client-approved title already ends with the site name, so the layout's "%s | FRAMESETU" is skipped.
    title: { absolute: about.seo.title },
    description: about.seo.description,
    alternates: { canonical: url },
    openGraph: { title: about.seo.title, description: about.seo.description, url, type: "website" },
    twitter: { title: about.seo.title, description: about.seo.description },
  };
}

export default async function AboutPage() {
  const { t, locale } = await getTranslator();
  const about = resolveAbout(aboutContent, locale);
  const people = visibleFounders(about.founders.people, isProduction);

  const labels: AboutLabels = {
    placeholderPhoto: t("about.placeholderPhoto"),
    unconfirmed: t("about.unconfirmed"),
    readStory: t("about.readStory"),
    portraitOf: t("about.portraitOf", { name: "{name}" }),
    placeholderFor: t("about.placeholderFor", { what: "{what}" }),
    founderNumber: t("about.founderNumber", { n: "{n}" }),
    foundersList: t("about.foundersList"),
    socialLinks: t("about.socialLinks", { name: "{name}" }),
    slotBackground: t("about.slotBackground"),
    slotCandid: t("about.slotCandid"),
    slotGroup: t("about.slotGroup"),
    slotPortrait: t("about.slotPortrait", { name: "{name}" }),
    specBackground: t("about.specBackground"),
    specCandid: t("about.specCandid"),
    specGroup: t("about.specGroup"),
    specPortrait: t("about.specPortrait"),
  };

  const jsonLd = buildAboutJsonLd({
    about,
    people,
    siteUrl: env.NEXT_PUBLIC_SITE_URL,
    siteName: site.name,
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <AboutView about={about} people={people} labels={labels} mode={{ isProduction }} />
    </>
  );
}
