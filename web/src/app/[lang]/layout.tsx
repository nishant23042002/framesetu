import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import { env, isProduction } from "@/config/env";
import { features } from "@/config/flags";
import { site } from "@/config/site";
import { locales } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { fontVariables } from "@/lib/fonts";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SkipLink } from "@/components/layout/SkipLink";
import { TabBar, tabCount } from "@/components/layout/TabBar";
import { MotionInit } from "@/components/layout/MotionInit";
import { FloatingTools } from "@/components/layout/FloatingTools";
import { ShortlistTray } from "@/components/layout/ShortlistTray";
import { THEME_COLOR, THEME_SCRIPT } from "@/components/layout/theme";
import { getHomeData } from "@/lib/catalog";
import { SignInModal } from "@/components/auth/SignInModal";
import { buildSignInLabels } from "@/components/auth/sign-in-labels";
import { isDevLike } from "@/config/env";
import { localizedPath } from "@/i18n/config";
import { availableChannels } from "@/lib/otp/channels";

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: `${site.name} | ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    siteName: site.name,
    type: "website",
    locale: "en_IN",
    title: `${site.name} | ${site.tagline}`,
    description: site.description,
    // The share image is the logo card (app/opengraph-image.png), not a photograph (prompt 6A.7).
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: `${site.name}: ${site.tagline}` }],
  },
  // Staging and local builds must never be indexed; only production is.
  robots: isProduction ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: THEME_COLOR.light,
};

/** One page set per language. English is the only one for now; others are added in i18n/config.ts. */
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { t, locale } = await getTranslator();
  // Which home sections have something to show: links to the others are left out of the menus.
  const { sections, suggestions, popular } = await getHomeData();

  return (
    <html lang={locale} data-theme="light" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <SkipLink label={t("a11y.skipToContent")} />
        <Header
          locale={locale}
          t={t}
          on={features}
          sections={sections}
          suggestions={suggestions}
          popular={popular}
        />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer
          locale={locale}
          t={t}
          on={features}
          sections={sections}
          reserveTabBar={tabCount(sections) >= 2}
        />
        <TabBar locale={locale} t={t} on={features} sections={sections} />
        <FloatingTools
          toDark={t("theme.switchToDark")}
          toLight={t("theme.switchToLight")}
          shortlistLabel={t("header.shortlist")}
          toolsLabel={t("header.tools")}
          shortlistHref={
            features.shortlist && (!sections || sections.creators) ? localizedPath(locale, "/#creators") : null
          }
        />
        {features.shortlist ? (
          <ShortlistTray
            showActions={features.enquiries}
            copy={{
              tray: t("shortlist.tray"),
              count: t("shortlist.count", { n: "{n}" }),
              slotEmpty: t("shortlist.slotEmpty"),
              remove: t("shortlist.remove", { name: "{name}" }),
              clear: t("shortlist.clear"),
              compare: t("shortlist.compare"),
              enquire: t("shortlist.enquire"),
              added: t("shortlist.added", { name: "{name}" }),
              removed: t("shortlist.removed", { name: "{name}" }),
              full: t("shortlist.full"),
            }}
          />
        ) : null}
        {/* Sign in is a modal on every page. */}
        <SignInModal
          labels={buildSignInLabels(t)}
          lang={locale}
          channels={availableChannels()}
          dev={isDevLike}
          demo={[
            ["Customer", "00000 00001"],
            ["Admin", "00000 00002"],
            ["Creator (photography)", "00000 00101"],
            ["Creator (beauty)", "00000 00107"],
          ]}
          outboxHref={localizedPath(locale, "/dev/outbox")}
        />
        <MotionInit />
      </body>
    </html>
  );
}
