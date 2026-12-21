import Link from "next/link";
import type { Translate } from "@/i18n/translator";
import { localizedPath, type Locale } from "@/i18n/config";
import { TAB_ITEMS, visibleItems, type SectionPresence } from "@/config/nav";
import type { Features } from "@/config/flags";
import { cn } from "@/components/ui/cn";
import { ShortlistBadge } from "./ShortlistBits";
import { BookmarkIcon, HomeIcon, SearchIcon, UserPlusIcon } from "@/components/ui/icons";

const ICONS = {
  home: HomeIcon,
  search: SearchIcon,
  shortlist: BookmarkIcon,
  join: UserPlusIcon,
} as const;

/** Number of tabs that will show; the layout uses it to decide whether to reserve space. */
export function tabCount(on: Features, sections?: SectionPresence): number {
  return visibleItems(TAB_ITEMS, on, sections).length;
}

/**
 * Phone-only bottom bar of task tabs (Home, Search, Shortlist, Join). It is drawn only when at
 * least two tabs exist, and it never includes "Our Story". Safe-area aware.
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
  const items = visibleItems(TAB_ITEMS, on, sections);
  if (items.length < 2) return null;

  return (
    <nav
      aria-label={`${t("a11y.tabNavigation")}${labelSuffix}`}
      className={cn(
        "grid border-t border-line bg-surface px-2 pt-1.5 pb-[max(12px,env(safe-area-inset-bottom))]",
        !inline && "fixed inset-x-0 bottom-0 z-[55] sm:hidden",
      )}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        return (
          <Link
            key={item.id}
            href={localizedPath(locale, item.href)}
            className="relative flex min-h-12 flex-col items-center justify-center gap-0.5 text-[11.5px] text-muted"
          >
            <Icon />
            {t(item.labelKey)}
            {item.icon === "shortlist" ? (
              <ShortlistBadge template={t("shortlist.badge", { n: "{n}" })} />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
