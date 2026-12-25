import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
// Here and not beside their screens: a prefetched link would preload them unused, and the browser warns.
import "@/styles/crumbs.css";
import "@/styles/discover.css";
import { env, isProduction } from "@/config/env";
import { site } from "@/config/site";
import { locales } from "@/i18n/config";
import { fontVariables } from "@/lib/fonts";
import { InlineScript } from "@/components/layout/InlineScript";
import { THEME_COLOR, THEME_SCRIPT } from "@/components/layout/theme";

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

import { getLocale } from "@/i18n/messages";

/**
 * The page shell shared by every area: the language, the fonts and the light/dark theme. What goes inside it
 * differs by area, with its own layout each:
 *   (site)    the public website: header, footer, tab bar, shortlist, the sign-in window
 *   (portal)  the staff console and the creator area: their own header and navigation, no public chrome
 */
export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  return (
    <html lang={locale} data-theme="light" className={fontVariables} suppressHydrationWarning>
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
