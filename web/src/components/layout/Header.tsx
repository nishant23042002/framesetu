import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { ButtonLink } from "@/components/ui/Button";
import { localizedPath, type Locale } from "@/i18n/config";
import type { Translate } from "@/i18n/translator";
import { NAV_ITEMS, visibleItems, type SectionPresence } from "@/config/nav";
import type { Features } from "@/config/flags";
import { MobileMenu } from "./MobileMenu";
import { ShortlistCounter } from "./ShortlistBits";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Sticky header. Wordmark 190px (148px on phones). The six links tighten their gaps below 1290px
 * and fold into the menu button below 1210px; the sixth, "Our Story", is the longest label.
 * Items appear only when their feature is on (config/flags.ts), so no link points nowhere.
 */
export function Header({
  locale,
  t,
  on,
  sections,
  labelSuffix = "",
}: {
  locale: Locale;
  t: Translate;
  on: Features;
  /** Which data-driven home sections exist; links to the others are left out. */
  sections?: SectionPresence;
  /** Added to the landmark names so a sample header in the style guide has its own unique labels. */
  labelSuffix?: string;
}) {
  const items = visibleItems(NAV_ITEMS, on, sections).map((item) => ({
    id: item.id,
    label: t(item.labelKey),
    href: localizedPath(locale, item.href),
  }));
  const joinHref = localizedPath(locale, "/join");
  const menuLinks = on.creatorSignup
    ? [...items, { id: "join", label: t("header.joinAsCreator"), href: joinHref }]
    : items;

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface">
      <div className="wrap flex h-[60px] items-center gap-2.5 sm:h-[76px] sm:gap-3.5 md:gap-7">
        <Link
          href={localizedPath(locale, "/")}
          aria-label={t("a11y.home")}
          className="block w-[148px] shrink-0 text-ink sm:w-[190px]"
        >
          <Wordmark label={t("a11y.wordmarkLabel")} className="block h-auto w-full" />
        </Link>

        {items.length > 0 ? (
          <nav
            aria-label={`${t("a11y.mainNavigation")}${labelSuffix}`}
            className="ml-3 hidden gap-4 text-[15px] lg:flex min-[1290px]:gap-[26px]"
          >
            {items.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="border-b border-transparent px-0.5 py-2 whitespace-nowrap transition-colors duration-200 hover:border-bracket"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}

        <div className="ml-auto flex items-center gap-3">
          <ThemeToggle toDarkLabel={t("theme.switchToDark")} toLightLabel={t("theme.switchToLight")} />
          {on.shortlist && (!sections || sections.creators) ? (
            <ShortlistCounter href={localizedPath(locale, "/#creators")} label={t("header.shortlist")} />
          ) : null}
          {on.creatorSignup ? (
            <div className="hidden md:block">
              <ButtonLink href={joinHref}>{t("header.joinAsCreator")}</ButtonLink>
            </div>
          ) : null}
          {menuLinks.length > 0 ? (
            <MobileMenu
              links={menuLinks}
              openLabel={t("a11y.menu")}
              closeLabel={t("a11y.closeMenu")}
              navLabel={`${t("a11y.mainNavigation")}${labelSuffix}`}
            />
          ) : null}
        </div>
      </div>
    </header>
  );
}
