"use client";

import Link from "next/link";
import { signOutAction } from "@/app/[lang]/(site)/sign-in/actions";
import { openNotices } from "@/components/notifications/NoticeCenter";
import { initialsOf } from "@/lib/auth/person";
import { announceSessionChange, audienceOf, useSession } from "@/lib/auth/use-session";
import { rememberContact } from "@/lib/contact-memory";
import { Fragment, useEffect, useId, useRef, type CSSProperties } from "react";
import { ArrowRightIcon, SearchIcon } from "@/components/ui/icons";
import type { HeaderCopy, HeaderLink, OwnAreas } from "./HeaderBar";
import { CRAFT_ICONS, NAV_ICONS } from "./nav-icons";
import { ThemeToggle } from "./ThemeToggle";

/** "Every moment deserves its *frame.*": the asterisk-marked word is set in the accent serif italic. */
function Accent({ text }: { text: string }) {
  return (
    <>
      {text
        .split("*")
        .map((part, i) => (i % 2 === 1 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>))}
    </>
  );
}

/**
 * How big each frame is on the menu's contact sheet. The first link is the big one; if an odd number are
 * left after it, the last is a wide, shallow one; the rest are squares. (With all six links that is wide,
 * four squares, wide.)
 */
function sizes(count: number): ("wide" | "sq")[] {
  return Array.from({ length: count }, (_, i) =>
    i === 0 || (i === count - 1 && (count - 1) % 2 === 1) ? "wide" : "sq",
  );
}

/**
 * The full-screen menu for widths where the header links do not fit (below 1100px). It is a contact sheet:
 * every link is a numbered frame with its own colour artwork, an icon, a line about it, and viewfinder
 * corners that snap in when you press it (and stay on the page you are on). Beside it, or below it on a
 * phone, come the Join button, the four crafts, the brand line and the theme switch. It opens as a circle
 * of glass growing out of the menu button and shrinks back into it. It is always in the page once it has
 * been opened, so closing is instant; while closed it is hidden and inert (not reachable by Tab or a
 * screen reader). HeaderBar owns open/closed, Escape, and returning focus to the menu button.
 */
export function MenuSheet({
  id,
  open,
  links,
  current,
  copy,
  joinHref,
  ownAreas,
  signInHref,
  accountHref,
  adminAccountHref,
  craftHref,
  craftBase,
  onNavigate,
  onSearch,
}: {
  id: string;
  open: boolean;
  links: HeaderLink[];
  current: Record<string, "page" | "location">;
  copy: HeaderCopy;
  joinHref: string | null;
  ownAreas?: OwnAreas;
  signInHref: string | null;
  accountHref: string;
  adminAccountHref: string;
  craftHref: string | null;
  /** The category pages' address ("/c"), when they exist. */
  craftBase: string | null;
  onNavigate: () => void;
  onSearch: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const uid = useId();
  const { user } = useSession();
  const audience = audienceOf(user);
  const own = audience === "creator" ? ownAreas?.creator : audience === "team" ? ownAreas?.team : null;

  // The attribute is written straight to the element: the closed state is painted first, so even the very
  // first opening animates, and no extra render is needed.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open) {
      void el.getBoundingClientRect();
      el.dataset.open = "";
      el.querySelector<HTMLElement>("nav a")?.focus({ preventScroll: true });
    } else {
      delete el.dataset.open;
    }
  }, [open]);

  const crafts = [
    { key: "photo", slug: "photography", label: copy.craftPhoto, Icon: CRAFT_ICONS.photo },
    { key: "film", slug: "films-and-videography", label: copy.craftFilm, Icon: CRAFT_ICONS.film },
    { key: "beauty", slug: "beauty-and-makeup", label: copy.craftBeauty, Icon: CRAFT_ICONS.beauty },
    { key: "salon", slug: "salon-and-beauty", label: copy.craftSalon, Icon: CRAFT_ICONS.salon },
  ];
  const size = sizes(links.length);
  // Pieces animate in one after another; the count carries on past the frames into the side column.
  const after = links.length;

  return (
    <div id={id} ref={ref} className="hdr-sheet" inert={!open}>
      <div className="hdr-sheet-in" data-lenis-prevent>
        <button
          type="button"
          className="hdr-sheet-search"
          onClick={onSearch}
          style={{ "--i": 0 } as CSSProperties}
        >
          <SearchIcon strokeWidth={1.5} />
          <span>{copy.searchPlaceholder}</span>
        </button>

        <nav aria-label={copy.nav}>
          <ul className="hdr-sheet-list" data-count={links.length}>
            {links.map((link, i) => {
              const Icon = NAV_ICONS[link.id];
              const desc = copy.desc[link.id];
              const descId = `${uid}-d${i}`;
              return (
                <li key={link.id} data-size={size[i]} style={{ "--i": i + 1 } as CSSProperties}>
                  <Link
                    href={link.href}
                    className="hdr-frame"
                    data-art={link.id}
                    aria-current={current[link.id]}
                    // The line under the name is the link's description, not part of its name.
                    aria-describedby={desc ? descId : undefined}
                    onClick={onNavigate}
                  >
                    <span className="fr-top" aria-hidden="true">
                      <span className="fr-n">{String(i + 1).padStart(2, "0")}</span>
                      <span className="fr-ic">
                        {Icon ? <Icon width={20} height={20} strokeWidth={1.5} /> : null}
                      </span>
                    </span>
                    <span className="fr-txt">
                      <span className="fr-t">{link.label}</span>
                      {desc ? (
                        <small className="fr-d" id={descId} aria-hidden="true">
                          {desc}
                        </small>
                      ) : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="hdr-sheet-side">
          {user ? (
            <div className="hdr-sheet-me" style={{ "--i": after + 1 } as CSSProperties}>
              <p>
                <span aria-hidden="true">{initialsOf(user.name) || "·"}</span>
                <b>{user.name ?? user.who}</b>
              </p>
              <div>
                <a href={audience === "team" ? adminAccountHref : accountHref} onClick={onNavigate}>
                  {copy.myAccount}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate();
                    openNotices();
                  }}
                >
                  {copy.notifications}
                  {user.unread > 0 ? <em>{user.unread > 9 ? "9+" : user.unread}</em> : null}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await signOutAction();
                    rememberContact(null);
                    announceSessionChange();
                    // A full reload on purpose: nothing from the signed-in page stays behind.
                    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                    window.location.assign("/");
                  }}
                >
                  {copy.signOut}
                </button>
              </div>
            </div>
          ) : null}
          {joinHref ? (
            <Link
              href={own ? own.href : joinHref}
              className="hdr-sheet-cta"
              onClick={onNavigate}
              style={{ "--i": after + 1 } as CSSProperties}
            >
              <span>{own ? own.label : copy.join}</span>
              <span className="arr" aria-hidden="true">
                <ArrowRightIcon width={18} height={18} strokeWidth={1.7} />
              </span>
            </Link>
          ) : null}

          {signInHref && audience === "visitor" ? (
            <Link
              href={signInHref}
              className="hdr-sheet-signin"
              onClick={onNavigate}
              style={{ "--i": after + 1 } as CSSProperties}
            >
              {copy.signIn}
            </Link>
          ) : null}

          {craftHref ? (
            <div
              role="group"
              aria-label={copy.craftsTitle}
              className="hdr-crafts"
              style={{ "--i": after + 2 } as CSSProperties}
            >
              <p aria-hidden="true">{copy.craftsTitle}</p>
              <ul>
                {crafts.map(({ key, slug, label, Icon }) => (
                  <li key={key}>
                    <Link href={craftBase ? `${craftBase}/${slug}` : craftHref} className="hdr-craft" onClick={onNavigate}>
                      <Icon width={22} height={22} strokeWidth={1.4} aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="hdr-sheet-statement" style={{ "--i": after + 3 } as CSSProperties}>
            <Accent text={copy.statement} />
          </p>

          <div className="hdr-sheet-theme" style={{ "--i": after + 4 } as CSSProperties}>
            <span aria-hidden="true">{copy.themeLabel}</span>
            <ThemeToggle toDarkLabel={copy.toDark} toLightLabel={copy.toLight} />
          </div>
        </div>
      </div>
    </div>
  );
}
