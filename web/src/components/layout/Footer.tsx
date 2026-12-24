import Link from "next/link";
import { JoinGate } from "@/components/layout/JoinGate";
import { Wordmark } from "@/components/brand/Wordmark";
import { localizedPath, type Locale } from "@/i18n/config";
import type { Translate } from "@/i18n/translator";
import { visibleColumns, type SectionPresence } from "@/config/nav";
import type { Features } from "@/config/flags";
import { site } from "@/config/site";
import { cn } from "@/components/ui/cn";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import { BackToTop } from "./BackToTop";

/**
 * Footer, redesigned: a big closing line (the tagline, its last word in the serif italic) with a gold
 * thread under it, the link columns as a quiet grid whose links slide and show an arrow on hover, the
 * contact details as chips, a back-to-top button, and an oversized ghost name that fades into the page's
 * edge. The contact details and the legal entity are placeholders until the client supplies them
 * (PLACEHOLDERS.md). The columns come from the nav config as before (a column with no visible link is
 * left out). Styles: styles/footer.css.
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
  /** Adds bottom space so the phone dock never covers the last line. */
  reserveTabBar: boolean;
  /** Added to the landmark names (style guide samples). */
  labelSuffix?: string;
}) {
  const columns = visibleColumns(on, sections);
  const cut = site.tagline.lastIndexOf(" ");
  const lead = site.tagline.slice(0, cut);
  const last = site.tagline.slice(cut + 1);
  const joinItem = columns.flatMap((c) => c.items).find((i) => i.href.startsWith("/join"));

  return (
    <footer className={cn("ft", reserveTabBar && "ft-reserve")}>
      <div className="wrap">
        <div className="ft-hero">
          <h2 className="ft-big">
            {lead} <em>{last}</em>
          </h2>
          <div className="ft-hero-side">
            {joinItem ? (
              <JoinGate>
                <Link href={localizedPath(locale, joinItem.href)} className="ft-cta">
                  <span>{t(joinItem.labelKey)}</span>
                  <span className="ft-cta-ico" aria-hidden="true">
                    <ArrowUpRightIcon width={18} height={18} />
                  </span>
                </Link>
              </JoinGate>
            ) : null}
            <BackToTop label={t("footer.backToTop")} />
          </div>
        </div>

        <div className={cn("ft-grid", columns.length === 0 && "ft-grid-solo")}>
          <div className="ft-brand">
            <Link href={localizedPath(locale, "/")} aria-label={t("a11y.home")} className="ft-mark">
              <Wordmark label={t("a11y.wordmarkLabel")} className="block h-auto w-full" />
            </Link>
            <ul className="ft-contact">
              <li>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </li>
              <li>
                <a href={site.phoneHref}>{site.phone}</a>
              </li>
              <li>
                <span>{t("footer.socialToCome")}</span>
              </li>
            </ul>
          </div>

          {/* The Join link is the big button above; it is not listed a second time in a column. */}
          {columns.map((column) => ({ ...column, items: column.items.filter((i) => i !== joinItem) })).filter((c) => c.items.length > 0).map((column) => (
            <nav key={column.id} aria-label={`${t(column.headingKey)}${labelSuffix}`} className="ft-col">
              <h3 className="type-eyebrow">{t(column.headingKey)}</h3>
              <ul>
                {column.items.map((item) => (
                  <li key={item.id}>
                    <Link href={localizedPath(locale, item.href)} className="ft-link">
                      <span>{t(item.labelKey)}</span>
                      <ArrowUpRightIcon width={15} height={15} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="ft-legal">© {site.legalEntity}</p>
      </div>
      <p className="ft-ghost" aria-hidden="true">
        FRAMESETU
      </p>
    </footer>
  );
}
