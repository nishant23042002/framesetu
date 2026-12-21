import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { localizedPath, type Locale } from "@/i18n/config";
import type { Translate } from "@/i18n/translator";
import { visibleColumns, type SectionPresence } from "@/config/nav";
import type { Features } from "@/config/flags";
import { site } from "@/config/site";
import { cn } from "@/components/ui/cn";

/**
 * Footer: wordmark and tagline, the link columns from the preview (a column with no visible link
 * is left out), and the contact line. The contact details and the legal entity are placeholders
 * until the client supplies them (PLACEHOLDERS.md).
 */
export function Footer({
  locale,
  t,
  on,
  sections,
  reserveTabBar,
  labelSuffix = "",
}: {
  locale: Locale;
  t: Translate;
  on: Features;
  sections?: SectionPresence;
  /** Adds bottom space so the phone tab bar never covers the last line. */
  reserveTabBar: boolean;
  /** Added to the landmark names (style guide samples). */
  labelSuffix?: string;
}) {
  const columns = visibleColumns(on, sections);

  return (
    <footer
      className={cn(
        "border-t border-line bg-surface-2 pt-12 sm:pt-16",
        reserveTabBar ? "pb-28 sm:pb-8" : "pb-8",
      )}
    >
      <div className="wrap">
        <div
          className={cn(
            "grid gap-x-4 gap-y-7 sm:gap-8",
            columns.length > 0 ? "grid-cols-2 md:grid-cols-[1.5fr_repeat(3,1fr)]" : "grid-cols-1",
          )}
        >
          <div className={cn(columns.length > 0 && "col-span-2 md:col-span-1")}>
            <Link
              href={localizedPath(locale, "/")}
              aria-label={t("a11y.home")}
              className="block w-[200px] text-ink"
            >
              <Wordmark label={t("a11y.wordmarkLabel")} className="block h-auto w-full" />
            </Link>
            <p className="mt-3 text-sm text-muted">{site.tagline}</p>
          </div>

          {columns.map((column) => (
            <nav key={column.id} aria-label={`${t(column.headingKey)}${labelSuffix}`}>
              <h2 className="type-eyebrow mb-3.5">{t(column.headingKey)}</h2>
              <ul className="m-0 list-none p-0">
                {column.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={localizedPath(locale, item.href)}
                      className="block py-1.5 text-[15px] transition-colors duration-200 hover:text-accent"
                    >
                      {t(item.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="mt-10 border-t border-line pt-5 text-[13px] text-muted">
          {site.email} · {site.phone} · {t("footer.socialToCome")} · © {site.legalEntity}
        </p>
      </div>
    </footer>
  );
}
