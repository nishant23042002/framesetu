import { env, isProduction } from "@/config/env";
import { getTranslator } from "@/i18n/messages";
import { getCatalog } from "./fetch";
import { buildHome, buildListings, type HomeLabels } from "./home";
import type { HomeData, Listing, RawCatalog } from "./types";

const photoBase = () => `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio-public/`;

async function cardLabels(): Promise<{ labels: HomeLabels; locale: string }> {
  const { t, locale } = await getTranslator();
  const labels: HomeLabels = {
    roles: {
      photography: t("home.creators.roles.photography"),
      "films-and-videography": t("home.creators.roles.films-and-videography"),
      "beauty-and-makeup": t("home.creators.roles.beauty-and-makeup"),
      "salon-and-beauty": t("home.creators.roles.salon-and-beauty"),
    },
    fallbackRole: t("home.creators.roleFallback"),
    shortNames: {
      photography: t("home.creators.short.photography"),
      "films-and-videography": t("home.creators.short.films-and-videography"),
      "beauty-and-makeup": t("home.creators.short.beauty-and-makeup"),
      "salon-and-beauty": t("home.creators.short.salon-and-beauty"),
    },
    badgeVerified: t("home.creators.verified"),
    badgeListed: t("home.creators.listed"),
    familyPhoto: t("home.styles.photo"),
    familyBeauty: t("home.styles.beauty"),
  };
  return { labels, locale };
}

/**
 * The home page data for the current language: the cached catalog rows, turned into the page's shape.
 * Server only. The layout also calls it (to know which home sections exist, so the header never links
 * to a section that is not on the page); the cached read is shared.
 */
export async function getHomeData(): Promise<HomeData> {
  const { labels, locale } = await cardLabels();
  const raw = await getCatalog();
  return buildHome(raw, labels, { isProduction, locale, photoBase: photoBase() });
}

/** Everything the discovery pages (all creators, a category, a place) are built from. */
export async function getDirectory(): Promise<{ raw: RawCatalog; listings: Listing[]; locale: string }> {
  const { labels, locale } = await cardLabels();
  const raw = await getCatalog();
  return { raw, locale, listings: buildListings(raw, labels, { locale, photoBase: photoBase() }) };
}
