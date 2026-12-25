import type { Translate } from "@/i18n/translator";
import { localizedPath, type Locale } from "@/i18n/config";
import { DOCK_ITEMS, type SectionPresence } from "@/config/nav";
import type { Features } from "@/config/flags";
import { TabDock } from "./TabDock";

/** Number of tabs that will show; the layout uses it to decide whether to reserve space. */
export function tabCount(sections?: SectionPresence): number {
  return dockItems(sections).length;
}

/** A tab whose data section is missing is left out; a tab whose page is not built yet stays (as static). */
function dockItems(sections?: SectionPresence) {
  return DOCK_ITEMS.filter((item) => !item.section || !sections || sections[item.section]);
}

/**
 * Phone-only bottom dock of task tabs (Home, Search, Shortlist, Sign in). It is drawn only when at
 * least two tabs exist, and it never includes "Our Story". Safe-area aware. The look and the
 * sliding viewfinder are in TabDock and styles/dock.css.
 */
export function TabBar({
  locale,
  t,
  on,
  sections,
  inline = false,
  labelSuffix = "",
}: {
  locale: Locale;
  t: Translate;
  on: Features;
  sections?: SectionPresence;
  /** Draws the bar in the flow instead of fixed to the screen (style guide only). */
  inline?: boolean;
  labelSuffix?: string;
}) {
  const items = dockItems(sections);
  if (items.length < 2) return null;

  return (
    <TabDock
      inline={inline}
      label={`${t("a11y.tabNavigation")}${labelSuffix}`}
      badgeTemplate={t("shortlist.badge", { n: "{n}" })}
      accountLabel={t("tabs.account")}
      accountHref={localizedPath(locale, "/account")}
      unreadTemplate={t("tabs.unread", { n: "{n}" })}
      studio={{
        creator: { href: localizedPath(locale, "/creator"), label: t("tabs.studio") },
        team: { href: localizedPath(locale, "/admin"), label: t("tabs.console") },
      }}
      items={items.map((item) => ({
        id: item.id,
        // A page that is not built yet is a static tab: it points at its section on the home page instead.
        href: localizedPath(locale, on[item.feature] ? item.href : `/#${item.target}`),
        label: t(item.labelKey),
        icon: item.icon,
        target: on[item.feature] ? undefined : item.target,
      }))}
    />
  );
}
