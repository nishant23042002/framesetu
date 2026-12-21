import Link from "next/link";
import { isDevLike } from "@/config/env";
import { getTranslator } from "@/i18n/messages";
import { localizedPath } from "@/i18n/config";

/**
 * Holding page for the foundations build (M1a). The real home page (deck, feed, categories...)
 * is built in M2a. Only the client's own brand words are shown: the descriptor and the tagline.
 */
export default async function HomePage() {
  const { t, locale } = await getTranslator();

  return (
    <div className="wrap py-16 sm:py-24 md:py-32">
      <p className="type-eyebrow">{t("home.eyebrow")}</p>
      <h1 className="mt-4 max-w-[12em] type-display">
        {t("home.headlineBefore")} <em className="type-em">{t("home.headlineEmphasis")}</em>
      </h1>

      {isDevLike ? (
        <aside
          aria-label={t("dev.statusLabel")}
          className="mt-12 max-w-xl rounded-card border border-line bg-card p-5 text-sm text-muted"
        >
          <p className="mb-2 type-label text-accent">{t("dev.statusLabel")}</p>
          <p>{t("dev.statusText")}</p>
          <ul className="mt-3 flex list-none flex-col gap-1 p-0">
            {(
              [
                ["/dev/styleguide", t("dev.styleGuideLink")],
                ["/sign-in", t("dev.signInLink")],
                ["/dev/outbox", t("dev.outboxLink")],
              ] as const
            ).map(([path, label]) => (
              <li key={path}>
                <Link
                  href={localizedPath(locale, path)}
                  className="inline-flex min-h-[44px] items-center text-ink underline underline-offset-4 hover:text-accent"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </div>
  );
}
