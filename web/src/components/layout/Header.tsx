import Link from "next/link";
import { Fragment, useId, type CSSProperties } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import type { SearchSuggestion } from "@/components/home/HeroSearch";
import { AccountMenu } from "./AccountMenu";
import { ArrowRightIcon, ArrowUpRightIcon, ChevronDownIcon, SearchIcon } from "@/components/ui/icons";
import { localizedPath, type Locale } from "@/i18n/config";
import type { MessageKey, Translate } from "@/i18n/translator";
import { NAV_ITEMS, visibleItems, type SectionPresence } from "@/config/nav";
import { DISCOVER_IDS } from "@/config/nav-groups";
import type { Features } from "@/config/flags";
import { HeaderBar, type HeaderCopy } from "./HeaderBar";
import { NAV_ICONS } from "./nav-icons";

const DESCRIPTIONS: Record<string, MessageKey> = {
  inspiration: "header.descInspiration",
  categories: "header.descCategories",
  styles: "header.descStyles",
  locations: "header.descLocations",
  trust: "header.descTrust",
  "our-story": "header.descOurStory",
};

/** "Find your *look*": the asterisk-marked word is set in the accent serif italic. */
function Accent({ text }: { text: string }) {
  return (
    <>
      {text
        .split("*")
        .map((part, i) => (i % 2 === 1 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>))}
    </>
  );
}

/** A link label that rolls up on hover: the second copy is hidden from screen readers. */
function Roll({ children }: { children: string }) {
  return (
    <span className="hdr-roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
}

/**
 * The header: flat, docked to the top, with the logo in the middle. Wide screens put "Discover" (the four
 * home sections, as a panel that drops from the bar), Trust and Our Story on the left and search, theme,
 * the shortlist and "Join" on the right. Below 1100px the left holds the menu button and the links live
 * in the full-screen menu. It is clear over the page at the top and turns to frosted glass once you scroll,
 * with a golden-hour reading line along its bottom edge.
 *
 * Everything static is drawn here on the server (the logo, links and panel), so the browser's JavaScript
 * only adds behaviour (HeaderBar). Items appear only when their feature is on (config/flags.ts), so no
 * link points nowhere.
 */
export function Header({
  locale,
  t,
  on,
  sections,
  suggestions = [],
  popular = [],
  labelSuffix = "",
}: {
  locale: Locale;
  t: Translate;
  on: Features;
  /** Which data-driven home sections exist; links to the others are left out. */
  sections?: SectionPresence;
  /** Real service, style and place names for the search palette (the same list the home search uses). */
  suggestions?: SearchSuggestion[];
  popular?: string[];
  /** Added to the landmark names so a sample header in the style guide has its own unique labels. */
  labelSuffix?: string;
}) {
  const megaId = useId();
  const links = visibleItems(NAV_ITEMS, on, sections).map((item) => ({
    id: item.id,
    label: t(item.labelKey),
    href: localizedPath(locale, item.href),
  }));
  const group = links.filter((l) => DISCOVER_IDS.includes(l.id));
  const singles = links.filter((l) => !DISCOVER_IDS.includes(l.id));

  const copy: HeaderCopy = {
    home: t("a11y.home"),
    wordmark: t("a11y.wordmarkLabel"),
    nav: `${t("a11y.mainNavigation")}${labelSuffix}`,
    menu: t("a11y.menu"),
    closeMenu: t("a11y.closeMenu"),
    toDark: t("theme.switchToDark"),
    toLight: t("theme.switchToLight"),
    join: t("header.joinAsCreator"),
    signIn: t("header.signIn"),
    shortlist: t("header.shortlist"),
    search: t("header.search"),
    searchDialog: t("header.searchDialog"),
    searchPlaceholder: t("header.searchPlaceholder"),
    searchClose: t("header.searchClose"),
    searchTry: t("header.searchTry"),
    jumpTo: t("header.jumpTo"),
    groupPopular: t("home.search.groupPopular"),
    groupServices: t("home.search.groupServices"),
    groupStyles: t("home.search.groupStyles"),
    groupPlaces: t("home.search.groupPlaces"),
    noMatch: t("home.search.noMatch"),
    soon: t("home.search.soon"),
    statement: t("header.menuStatement"),
    desc: Object.fromEntries(
      links.flatMap((l) => (DESCRIPTIONS[l.id] ? [[l.id, t(DESCRIPTIONS[l.id]!)] as const] : [])),
    ),
    discover: t("header.discover"),
    craftsTitle: t("header.craftsTitle"),
    craftPhoto: t("header.craftPhoto"),
    craftFilm: t("header.craftFilm"),
    craftBeauty: t("header.craftBeauty"),
    craftSalon: t("header.craftSalon"),
    themeLabel: t("header.themeLabel"),
    kbdNavigate: t("header.kbdNavigate"),
    kbdSelect: t("header.kbdSelect"),
    kbdClose: t("header.kbdClose"),
    notifications: t("header.notifications"),
    myAccount: t("header.myAccount"),
    signOut: t("header.signOut"),
  };

  const categories = links.find((l) => l.id === "categories");
  const homeHref = localizedPath(locale, "/");

  const logo = (
    <Link href={homeHref} aria-label={copy.home} className="hdr-logo" data-hdr-logo="">
      <Wordmark label={copy.wordmark} animated className="block h-auto w-full" />
    </Link>
  );

  const nav =
    links.length > 0 ? (
      <nav aria-label={copy.nav} className="hdr-nav">
        <ul className="hdr-links">
          <li className="hdr-spot" aria-hidden="true" />
          {group.length > 0 ? (
            <li className="hdr-drop">
              <button
                type="button"
                className="hdr-link"
                data-drop-trigger=""
                aria-expanded="false"
                aria-controls={megaId}
              >
                <Roll>{copy.discover}</Roll>
                <ChevronDownIcon className="chev" width={16} height={16} strokeWidth={1.6} />
              </button>
            </li>
          ) : null}
          {singles.map((link) => (
            <li key={link.id}>
              <Link href={link.href} className="hdr-link" data-link-id={link.id}>
                <Roll>{link.label}</Roll>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    ) : null;

  const joinHref = on.creatorSignup ? localizedPath(locale, "/join") : null;
  // "Sign in" opens the sign-in modal (the modal listens for clicks on links to /sign-in), so it works
  // without leaving the page. The same link is a real page address if scripts have not loaded.
  const signInHref = on.homeSections ? localizedPath(locale, "/sign-in") : null;
  const joinLink = joinHref ? (
    <Link href={joinHref} className="hdr-cta">
      <span className="lbl">{copy.join}</span>
      <span className="arr" aria-hidden="true">
        <ArrowRightIcon width={16} height={16} strokeWidth={1.7} />
      </span>
    </Link>
  ) : null;
  // The account menu also owns the call to action: it follows where a signed-in person is on the way to being a
  // creator (become a creator, your application, creator area). Everyone else sees "Join as a Creator".
  const cta = signInHref ? (
    <AccountMenu
      href={signInHref}
      adminHref={localizedPath(locale, "/admin")}
      creatorHref={localizedPath(locale, "/creator")}
      joinHref={joinHref}
      accountHref={localizedPath(locale, "/account")}
      labels={{
        signIn: copy.signIn,
        account: t("header.account"),
        admin: t("header.adminConsole"),
        creator: t("header.creatorArea"),
        becomeCreator: t("header.becomeCreator"),
        application: t("header.yourApplication"),
        signOut: t("header.signOut"),
        notifications: t("header.notifications"),
        myAccount: t("header.myAccount"),
        unread: t("header.unread", { n: "{n}" }),
        join: copy.join,
      }}
    />
  ) : (
    joinLink
  );

  const mega =
    group.length > 0 ? (
      <div id={megaId} className="hdr-mega" data-mega="" inert>
        <div className="hdr-mega-in">
          <div className="hdr-mega-intro">
            <p className="hdr-eyebrow">
              <i aria-hidden="true" />
              {copy.discover}
            </p>
            <p className="hdr-mega-title">
              <Accent text={t("header.megaTitle")} />
            </p>
            <p className="hdr-mega-lead">{t("header.megaLead")}</p>
            {popular.length > 0 ? (
              <div className="hdr-mega-pop">
                <p>{t("header.popularNow")}</p>
                <div>
                  {popular.slice(0, 3).map((q) => (
                    <button key={q} type="button" className="hdr-pop" data-popular={q}>
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          <ul className="hdr-tiles">
            {group.map((link, index) => {
              const Icon = NAV_ICONS[link.id];
              const desc = DESCRIPTIONS[link.id];
              return (
                <li key={link.id} style={{ "--i": index + 1 } as CSSProperties}>
                  <Link href={link.href} className="hdr-tile" data-link-id={link.id}>
                    <span className="ico" aria-hidden="true">
                      {Icon ? <Icon width={22} height={22} strokeWidth={1.4} /> : null}
                    </span>
                    <span className="txt">
                      <b>{link.label}</b>
                      {desc ? <small>{t(desc)}</small> : null}
                    </span>
                    <ArrowUpRightIcon className="go" width={18} height={18} strokeWidth={1.5} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    ) : null;

  return (
    <header className="hdr">
      <HeaderBar
        logo={logo}
        nav={nav}
        mega={mega}
        links={links}
        cta={cta}
        searchIcon={<SearchIcon strokeWidth={1.5} />}
        joinHref={joinHref}
        accountHref={localizedPath(locale, "/account")}
        adminAccountHref={localizedPath(locale, "/admin/account")}
        ownAreas={{
          creator: { href: localizedPath(locale, "/creator"), label: t("header.creatorArea") },
          team: { href: localizedPath(locale, "/admin"), label: t("header.adminConsole") },
        }}
        signInHref={signInHref}
        craftHref={categories?.href ?? null}
        searchHref={on.discover ? localizedPath(locale, "/discover") : null}
        craftBase={on.discover ? localizedPath(locale, "/c") : null}
        copy={copy}
        suggestions={suggestions}
        popular={popular}
      />
    </header>
  );
}
