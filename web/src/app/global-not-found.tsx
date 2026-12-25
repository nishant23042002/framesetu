import type { Metadata } from "next";
import "@/styles/globals.css";
import { env } from "@/config/env";
import { fontVariables } from "@/lib/fonts";
import { getTranslator } from "@/i18n/messages";
import { Wordmark } from "@/components/brand/Wordmark";
import { ButtonLink } from "@/components/ui/Button";
import { InlineScript } from "@/components/layout/InlineScript";
import { THEME_SCRIPT } from "@/components/layout/theme";

/**
 * 404 for addresses that match no route at all. It bypasses the normal layout (the root layout
 * lives under [lang]), so it carries its own html, fonts, theme script and a small header.
 * English only: the language of an unmatched address is unknown.
 */
export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default async function GlobalNotFound() {
  const { t } = await getTranslator("en");
  return (
    <html lang="en" data-theme="light" className={fontVariables} suppressHydrationWarning>
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body className="min-h-dvh">
        <div className="wrap py-10">
          <span className="block w-[148px] text-ink sm:w-[190px]">
            <Wordmark label={t("a11y.wordmarkLabel")} className="block h-auto w-full" />
          </span>
        </div>
        <main id="main" className="wrap py-16 sm:py-24">
          <p className="type-eyebrow">404</p>
          <h1 className="mt-3 max-w-[14em] type-h2">{t("notFound.title")}</h1>
          <p className="mt-4 max-w-md text-muted">{t("notFound.text")}</p>
          <div className="mt-8">
            <ButtonLink href="/">{t("notFound.backHome")}</ButtonLink>
          </div>
        </main>
      </body>
    </html>
  );
}
