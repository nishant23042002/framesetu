import { isProduction } from "@/config/env";
import { getTranslator } from "@/i18n/messages";
import { getCatalog } from "./fetch";
import { buildHome, type HomeLabels } from "./home";
import type { HomeData } from "./types";

/**
 * The home page data for the current language: the cached catalog rows, turned into the page's shape.
 * Server only. The layout also calls it (to know which home sections exist, so the header never links
 * to a section that is not on the page); the cached read is shared.
 */
export async function getHomeData(): Promise<HomeData> {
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
  const raw = await getCatalog();
  return buildHome(raw, labels, { isProduction, locale });
}
