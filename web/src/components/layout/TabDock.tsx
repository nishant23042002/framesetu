"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import { audienceOf, useSession } from "@/lib/auth/use-session";
import { BookmarkIcon, HomeIcon, PaletteIcon, SearchIcon, UserIcon } from "@/components/ui/icons";
import { useShortlist } from "@/lib/shortlist/store";

const ICONS = {
  home: HomeIcon,
  styles: PaletteIcon,
  search: SearchIcon,
  shortlist: BookmarkIcon,
  signin: UserIcon,
} as const;

export type DockItem = {
  id: string;
  /** Already localised, e.g. "/en#creators". */
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  /** Set on a tab whose page is not built yet: the id of the section it scrolls to (and does nothing if absent). */
  target?: string;
};

const clean = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);

/** The colours each photo "develops" into. Decoration only. */
const DEVELOPED: Record<DockItem["icon"], string> = {
  home: "linear-gradient(140deg, #f7dca6, #e8708a)",
  styles: "linear-gradient(140deg, #b9a7e6, #5b3f8f)",
  search: "linear-gradient(140deg, #9fd0e6, #3c6ea0)",
  shortlist: "linear-gradient(140deg, #f2a65e, #8a3b4a)",
  signin: "linear-gradient(140deg, #c9d6a8, #4c7a63)",
};

/**
 * The phone's bottom dock, "instant photo": a floating glass bar where the tab you are on is a small
 * instant photo that pops out of the bar, tilted, and slowly develops from blank to colour. Tap another tab
 * and the photo slides over and a fresh one ejects. Which tab is "on" comes from the path (and the #hash for
 * a tab that points into a section); a tap moves the photo at once, before the page has finished changing.
 * The shortlist count rides on the photo's corner when that tab is on. The photo is decoration (hidden from
 * screen readers); the links keep their real names. Motion is transform and opacity only.
 */
export function TabDock({
  items,
  label,
  badgeTemplate,
  accountLabel,
  accountHref,
  unreadTemplate,
  studio,
  inline,
}: {
  items: DockItem[];
  label: string;
  badgeTemplate: string;
  /** What the "Sign in" tab says once someone is signed in, and the account page it then opens. */
  accountLabel: string;
  accountHref: string;
  /** Contains {n}: read out when there are unread notifications. */
  unreadTemplate: string;
  /** Where the same tab goes for a creator or a team member: their own area, not a sign-in. */
  studio: { creator: { href: string; label: string }; team: { href: string; label: string } };
  inline: boolean;
}) {
  const path = clean(usePathname() ?? "/");
  const [hash, setHash] = useState("");
  const [tap, setTap] = useState<{ id: string; at: string } | null>(null);
  const count = useShortlist().length;
  // The server cannot know which page the visitor is really on (the home page is served from a hidden
  // address), so the photo is drawn only once the browser has taken over. False on the server and while
  // hydrating, true after: no mismatch, and the photo ejects as the page settles.
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  // The sign-in tab follows the person: Account for a customer, their own area for a creator or a team member.
  const { user } = useSession();
  const audience = audienceOf(user);
  const unread = user?.unread ?? 0;

  useEffect(() => {
    const read = () => setHash(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  // A tap counts until the page or section changes (then the path decides again).
  const tapped = tap && tap.at === `${path}${hash}` ? tap.id : null;

  const own = audience === "creator" ? studio.creator : audience === "team" ? studio.team : null;
  items = items.map((item) =>
    item.icon !== "signin"
      ? item
      : own
        ? { ...item, href: own.href, label: own.label }
        : audience === "member"
          ? { ...item, href: accountHref, label: accountLabel }
          : item,
  );

  const frag = (item: DockItem) => item.href.split("#")[1];
  const onPath = (item: DockItem) => clean(item.href.split("#")[0] || "/") === path;
  const fragOn = items.findIndex((item) => frag(item) && onPath(item) && hash === `#${frag(item)}`);
  const matches = items.map((item, i) => (frag(item) ? i === fragOn : onPath(item) && fragOn < 0));
  const found = items.findIndex((item) => item.id === tapped);
  const index = !ready ? -1 : found >= 0 ? found : matches.indexOf(true);

  // A static tab (its page is not built yet) scrolls to its section when this page has it, else does nothing.
  function press(item: DockItem, event: MouseEvent<HTMLAnchorElement>) {
    if (!item.target) {
      setTap({ id: item.id, at: `${path}${hash}` });
      return;
    }
    event.preventDefault();
    const section = document.getElementById(item.target);
    if (!section) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#${item.target}`);
    setHash(`#${item.target}`);
    if (item.icon === "search") {
      section.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    }
  }

  const active = index >= 0 ? items[index] : undefined;
  const ActiveIcon = active ? ICONS[active.icon] : null;
  const showCount = count > 0;

  return (
    <nav aria-label={label} className="dock" data-inline={inline ? "" : undefined}>
      <div className="dock-track" style={{ "--n": items.length, "--i": Math.max(index, 0) } as CSSProperties}>
        {active && ActiveIcon ? (
          <span className="dock-slot" aria-hidden="true">
            {/* A new key makes a new photo, so it ejects every time the tab changes. */}
            <span
              className="dock-pol"
              key={`${active.id}-${index}`}
              data-tilt={index % 2 === 0 ? "l" : "r"}
              style={{ "--dev": DEVELOPED[active.icon] } as CSSProperties}
            >
              <span className="dock-pimg">
                <ActiveIcon width={20} height={20} strokeWidth={1.8} />
              </span>
              {active.icon === "shortlist" && showCount ? (
                <b className="dock-badge" key={count}>
                  {count}
                </b>
              ) : null}
            </span>
          </span>
        ) : null}
        {items.map((item, i) => {
          const Icon = ICONS[item.icon];
          const on = i === index;
          return (
            <Link
              key={item.id}
              href={item.href}
              className="dock-tab"
              aria-current={on ? "page" : undefined}
              data-on={on ? "" : undefined}
              onClick={(event) => press(item, event)}
            >
              <span className="dock-ico">
                <Icon width={22} height={22} strokeWidth={1.5} />
                {item.icon === "signin" && unread > 0 ? (
                  <>
                    <i className="dock-dot" aria-hidden="true" />
                    <span className="sr-only">{unreadTemplate.replace("{n}", String(unread))}</span>
                  </>
                ) : null}
                {item.icon === "shortlist" && showCount ? (
                  <>
                    {on ? null : (
                      <b className="dock-badge" key={count} aria-hidden="true">
                        {count}
                      </b>
                    )}
                    <span className="sr-only">{badgeTemplate.replace("{n}", String(count))}</span>
                  </>
                ) : null}
              </span>
              <span className="dock-label">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
