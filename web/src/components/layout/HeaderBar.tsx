"use client";

import { usePathname } from "next/navigation";
import {
  Suspense,
  lazy,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { SearchSuggestion } from "@/components/home/HeroSearch";
import { DISCOVER_IDS } from "@/config/nav-groups";

export type HeaderLink = { id: string; label: string; href: string };

export type OwnAreas = { creator: { href: string; label: string }; team: { href: string; label: string } };

export type HeaderCopy = {
  home: string;
  wordmark: string;
  nav: string;
  menu: string;
  closeMenu: string;
  toDark: string;
  toLight: string;
  join: string;
  signIn: string;
  shortlist: string;
  search: string;
  searchDialog: string;
  searchPlaceholder: string;
  searchClose: string;
  /** "Try “{q}”": the example search that cycles inside the search box. */
  searchTry: string;
  jumpTo: string;
  groupPopular: string;
  groupServices: string;
  groupStyles: string;
  groupPlaces: string;
  noMatch: string;
  soon: string;
  /** "Every moment deserves its *frame.*": the asterisk-marked word is set in the accent serif italic. */
  statement: string;
  /** One line about each link, by link id, shown on the menu's frame tiles. */
  desc: Record<string, string>;
  discover: string;
  craftsTitle: string;
  craftPhoto: string;
  craftFilm: string;
  craftBeauty: string;
  craftSalon: string;
  themeLabel: string;
  kbdNavigate: string;
  kbdSelect: string;
  kbdClose: string;
  notifications: string;
  myAccount: string;
  signOut: string;
};

type Props = {
  /** The animated logo link, drawn on the server so its artwork stays out of the browser's JavaScript. */
  logo: ReactNode;
  /** The links (with the Discover button) and the Discover panel, also drawn on the server. */
  nav: ReactNode;
  mega: ReactNode;
  /** The Join button and the search icon are drawn on the server too (icons stay out of the browser's JavaScript). */
  cta: ReactNode;
  searchIcon: ReactNode;
  links: HeaderLink[];
  joinHref: string | null;
  /** The account pages the phone menu links to once someone is signed in. */
  accountHref?: string;
  adminAccountHref?: string;
  /** Where a signed-in creator or team member goes instead of "Join" (their own area). */
  ownAreas?: OwnAreas;
  /** Where "Sign in" points (it opens the modal); null when sign-in is not offered. */
  signInHref: string | null;
  /** Where the phone menu's craft tiles go (the Categories section), or null to leave them out. */
  craftHref: string | null;
  /** The creator list's and the category pages' addresses, when the browsing pages exist. */
  searchHref: string | null;
  craftBase: string | null;
  copy: HeaderCopy;
  suggestions: SearchSuggestion[];
  popular: string[];
};

// The menu and the search palette are only needed after a tap, so their code loads then (and starts
// loading when a pointer or the keyboard comes near the button). This keeps them out of the page's
// first JavaScript, which has a budget (docs/BLUEPRINT-TECHNICAL.md).
const loadMenu = () => import("./MenuSheet");
const loadPalette = () => import("./SearchPalette");
// React.lazy rather than next/dynamic: the same load-on-first-use, without next/dynamic's extra runtime in the first-load bundle.
const MenuSheet = lazy(() => loadMenu().then((m) => ({ default: m.MenuSheet })));
const SearchPalette = lazy(() => loadPalette().then((m) => ({ default: m.SearchPalette })));

/** Width where the links stop fitting beside the logo and fold into the menu (keep in step with header.css). */
const WIDE = "(min-width: 1100px)";

const pathOf = (href: string) => {
  const cut = href.search(/[?#]/);
  return cut === -1 ? href : href.slice(0, cut) || "/";
};
const hashOf = (href: string) => (href.includes("#") ? href.slice(href.indexOf("#") + 1) : null);
const normalize = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

/** Reads the browser's address after mount (a proxy rewrite makes the server's value differ, see the Next.js docs). */
function PathWatcher({ onPath }: { onPath: (path: string) => void }) {
  const path = usePathname();
  useEffect(() => {
    onPath(path);
  }, [path, onPath]);
  return null;
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The header's behaviour. The server draws every state with CSS alone (which controls show at which
 * width), so nothing jumps when this hydrates. In the browser it adds: a scroll state and a golden reading
 * line (written straight to the elements, no re-render per scroll), the glass spotlight that follows the
 * pointer along the links, the Discover panel (opens on hover or tap, closes on Escape or a click away),
 * a camera click on the logo (hover or focus), search (Ctrl or Cmd K, or "/"), and the menu for narrow screens.
 */
export function HeaderBar({
  logo,
  nav,
  mega,
  cta,
  searchIcon,
  links,
  joinHref,
  accountHref = "/account",
  adminAccountHref = "/admin/account",
  ownAreas,
  signInHref,
  craftHref,
  searchHref,
  craftBase,
  copy,
  suggestions,
  popular,
}: Props) {
  const barRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const kbdRef = useRef<HTMLElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const openTimer = useRef(0);
  const closeTimer = useRef(0);
  const pinned = useRef(false);

  const [path, setPath] = useState<string | null>(null);
  const [section, setSection] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuEver, setMenuEver] = useState(false);
  const [menuPending, startMenu] = useTransition();
  const [palette, setPalette] = useState<{ instant: boolean; query: string } | null>(null);

  const hasMenu = links.length > 0 || joinHref !== null;

  // ---- which link is current: the page for "Our Story", the section being read on the home page
  const here = path === null ? null : normalize(path);
  const spyIds = useMemo(
    () =>
      here === null
        ? []
        : links
            .filter((l) => hashOf(l.href) && normalize(pathOf(l.href)) === here)
            .map((l) => hashOf(l.href) as string),
    [links, here],
  );
  const spyKey = spyIds.join(",");
  const current = useMemo(() => {
    const result: Record<string, "page" | "location"> = {};
    if (here === null) return result;
    for (const l of links) {
      const p = normalize(pathOf(l.href));
      const h = hashOf(l.href);
      if (h) {
        if (p === here && section === h) result[l.id] = "location";
      } else if (p !== "/" && (here === p || here.startsWith(`${p}/`))) {
        result[l.id] = "page";
      }
    }
    return result;
  }, [links, here, section]);

  // The links are drawn on the server, so the current one is marked on the elements themselves.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    let inGroup = false;
    bar.querySelectorAll<HTMLElement>("[data-link-id]").forEach((el) => {
      const id = el.dataset.linkId ?? "";
      const value = current[id];
      if (value) {
        el.setAttribute("aria-current", value);
        if (DISCOVER_IDS.includes(id)) inGroup = true;
      } else {
        el.removeAttribute("aria-current");
      }
    });
    const trigger = bar.querySelector("[data-drop-trigger]");
    if (inGroup) trigger?.setAttribute("data-current", "");
    else trigger?.removeAttribute("data-current");
  }, [current]);

  // ---- scroll: glass after a few pixels, and the golden reading line
  useEffect(() => {
    const bar = barRef.current;
    const line = progressRef.current;
    if (!bar || !line) return;
    let frame = 0;
    let scrolled = false;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const next = y > 6;
      if (next !== scrolled) {
        scrolled = next;
        if (next) bar.dataset.scrolled = "";
        else delete bar.dataset.scrolled;
      }
      line.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // ---- which home section is being read
  useEffect(() => {
    if (!spyKey) return;
    const elements = spyKey
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0 || !("IntersectionObserver" in window)) return;
    const first = elements[0];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setSection(entry.target.id);
          else if (entry.target === first && entry.boundingClientRect.top > 0) setSection(null);
        }
      },
      { rootMargin: "-42% 0px -52% 0px" },
    );
    elements.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      setSection(null);
    };
  }, [spyKey]);

  // ---- search
  const openPalette = useCallback((instant: boolean, from?: HTMLElement | null, query = "") => {
    lastFocus.current =
      from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setMenuOpen(false);
    startTransition(() => setPalette({ instant, query }));
  }, []);
  const closePalette = useCallback(() => {
    setPalette(null);
    const target = lastFocus.current;
    requestAnimationFrame(() => {
      (target && target.isConnected ? target : searchButtonRef.current)?.focus({ preventScroll: true });
    });
  }, []);

  // ---- the glass spotlight behind the hovered or focused link
  const placeSpot = useCallback((li: HTMLElement) => {
    const ul = li.parentElement;
    if (!ul) return;
    const wasOn = "hover" in ul.dataset;
    // The first placement jumps (no glide in from the corner); moves after that glide.
    if (!wasOn) ul.dataset.snap = "";
    ul.style.setProperty("--sx", `${li.offsetLeft}px`);
    ul.style.setProperty("--sw", `${li.offsetWidth}px`);
    if (!wasOn) {
      void ul.offsetWidth;
      ul.dataset.hover = "";
      requestAnimationFrame(() => delete ul.dataset.snap);
    }
  }, []);
  const hideSpot = useCallback(() => {
    barRef.current?.querySelectorAll<HTMLElement>(".hdr-links").forEach((ul) => delete ul.dataset.hover);
  }, []);

  // ---- the Discover panel
  const dropIsOpen = () => barRef.current !== null && "drop" in barRef.current.dataset;
  const setDrop = useCallback((open: boolean, focusFirst = false) => {
    const bar = barRef.current;
    if (!bar) return;
    const trigger = bar.querySelector<HTMLElement>("[data-drop-trigger]");
    const panel = bar.querySelector<HTMLElement>("[data-mega]");
    if (!trigger || !panel) return;
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    trigger.setAttribute("aria-expanded", String(open));
    panel.toggleAttribute("inert", !open);
    if (open) bar.dataset.drop = "";
    else {
      delete bar.dataset.drop;
      pinned.current = false;
    }
    if (open && focusFirst) panel.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
  }, []);
  const scheduleDrop = useCallback(
    (open: boolean, delay: number) => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
      const id = window.setTimeout(() => setDrop(open), delay);
      if (open) openTimer.current = id;
      else closeTimer.current = id;
    },
    [setDrop],
  );

  useEffect(() => {
    function onDown(event: globalThis.PointerEvent) {
      const bar = barRef.current;
      if (bar && "drop" in bar.dataset && !bar.contains(event.target as Node)) setDrop(false);
    }
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
    };
  }, [setDrop]);

  // Close the panel when the page changes.
  useEffect(() => {
    setDrop(false);
  }, [path, setDrop]);

  // ---- the camera click, played when the logo is hovered or focused (the loop in logo.css plays the same move)
  const click = useCallback((logoEl: HTMLElement) => {
    if (calm() || logoEl.dataset.busy) return;
    // Not while the film strip is on show (or the letters are blacked out for it): the loop is already clicking.
    const shown = (selector: string) => {
      const el = logoEl.querySelector(selector);
      return el ? Number(getComputedStyle(el).opacity) : 1;
    };
    if (shown(".wm-film") > 0.02 || shown(".wm-letters") < 0.98) return;
    const gold = "#d1ae7c";
    const amber = "#f2a65e";
    const flash = "#ffd27a";
    logoEl.dataset.busy = "";
    // The two corners hunt for focus (in, a little back, in), lock and turn amber, kick in at the shutter, spring open.
    for (const [which, sign] of [
      ["tl", 1],
      ["br", -1],
    ] as const) {
      const corner = logoEl.querySelector<SVGPathElement>(`.wm-b[data-b="${which}"]`);
      if (!corner || typeof corner.animate !== "function") continue;
      const at = (x: number, y: number) => `${x * sign}px ${y * sign}px`;
      corner.animate(
        [
          { offset: 0, translate: "0 0", stroke: gold, easing: "ease-out" },
          { offset: 0.1, translate: at(22, 17), easing: "ease-in-out" },
          { offset: 0.192, translate: at(12, 9), easing: "cubic-bezier(0.3, 1.3, 0.6, 1)" },
          { offset: 0.308, translate: at(38, 29), stroke: amber, easing: "linear" },
          { offset: 0.531, translate: at(38, 29), stroke: amber, easing: "step-end" },
          { offset: 0.538, translate: at(46, 35), stroke: flash, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
          { offset: 0.6, translate: at(38, 29), stroke: amber, easing: "linear" },
          { offset: 0.738, translate: at(38, 29), stroke: amber, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" },
          { offset: 1, translate: "0 0", stroke: gold },
        ],
        { duration: 1300 },
      );
    }
    // The shutter: the letters black out for a beat, then come back.
    const letters = logoEl.querySelector<SVGGElement>(".wm-letters");
    if (letters && typeof letters.animate === "function") {
      letters.animate(
        [
          { offset: 0, opacity: 1 },
          { offset: 0.531, opacity: 1, easing: "step-end" },
          { offset: 0.538, opacity: 0 },
          { offset: 0.615, opacity: 0, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          { offset: 0.731, opacity: 1 },
          { offset: 1, opacity: 1 },
        ],
        { duration: 1300 },
      );
    }
    window.setTimeout(() => delete logoEl.dataset.busy, 1400);
  }, []);

  function onPointerOver(event: PointerEvent<HTMLDivElement>) {
    const target = event.target as Element;
    const mouse = event.pointerType === "mouse";

    const item = target.closest<HTMLElement>(".hdr-links > li:not(.hdr-spot)");
    if (item && mouse) placeSpot(item);
    else if (!item) hideSpot();

    if (mouse) {
      if (target.closest("[data-drop-trigger]")) {
        if (!dropIsOpen()) scheduleDrop(true, 80);
      } else if (target.closest("[data-mega]")) {
        window.clearTimeout(closeTimer.current);
      } else if (dropIsOpen() && !pinned.current) {
        scheduleDrop(false, 150);
      } else {
        window.clearTimeout(openTimer.current);
      }
    }

    const logoEl = target.closest<HTMLElement>("[data-hdr-logo]");
    if (logoEl && !logoEl.contains(event.relatedTarget as Node | null)) click(logoEl);
  }

  // A warm light follows the pointer across a Discover tile.
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const tile = (event.target as Element).closest<HTMLElement>(".hdr-tile");
    if (!tile) return;
    const box = tile.getBoundingClientRect();
    tile.style.setProperty("--mx", `${event.clientX - box.left}px`);
    tile.style.setProperty("--my", `${event.clientY - box.top}px`);
  }

  function onPointerLeave(event: PointerEvent<HTMLDivElement>) {
    hideSpot();
    window.clearTimeout(openTimer.current);
    if (event.pointerType === "mouse" && dropIsOpen() && !pinned.current) scheduleDrop(false, 160);
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as Element;
    if (target.closest("[data-drop-trigger]")) {
      if (!dropIsOpen()) {
        pinned.current = true;
        setDrop(true);
      } else if (!pinned.current) {
        pinned.current = true; // opened by hovering: a click keeps it open
      } else {
        setDrop(false);
      }
      return;
    }
    const popularButton = target.closest<HTMLElement>("[data-popular]");
    if (popularButton) {
      setDrop(false);
      openPalette(false, searchButtonRef.current, popularButton.dataset.popular ?? "");
      return;
    }
    if (target.closest("[data-mega] a")) setDrop(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    const trigger = barRef.current?.querySelector<HTMLElement>("[data-drop-trigger]");
    if (event.key === "Escape" && dropIsOpen()) {
      event.preventDefault();
      const inside = target.closest("[data-mega]");
      setDrop(false);
      if (inside) trigger?.focus({ preventScroll: true });
      return;
    }
    if (event.key === "ArrowDown" && target.closest("[data-drop-trigger]")) {
      event.preventDefault();
      pinned.current = true;
      setDrop(true, true);
      return;
    }
    const panel = target.closest<HTMLElement>("[data-mega]");
    if (panel && ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(event.key)) {
      const items = Array.from(panel.querySelectorAll<HTMLElement>("a, button"));
      const at = items.indexOf(target.closest<HTMLElement>("a, button") as HTMLElement);
      if (at === -1) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
      items[(at + step + items.length) % items.length]?.focus({ preventScroll: true });
    }
  }

  function onFocus(event: FocusEvent<HTMLDivElement>) {
    const logoEl = (event.target as Element).closest<HTMLElement>("[data-hdr-logo]");
    if (logoEl && (event.target as HTMLElement).matches(":focus-visible")) click(logoEl);
    const item = (event.target as Element).closest<HTMLElement>(".hdr-links > li:not(.hdr-spot)");
    if (item && (event.target as HTMLElement).matches(":focus-visible")) placeSpot(item);
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget as Element | null;
    if (!next || !next.closest(".hdr-links")) hideSpot();
    if (dropIsOpen() && next && !next.closest(".hdr-drop, [data-mega]")) setDrop(false);
  }

  useEffect(() => {
    // The hint is drawn from this attribute by CSS, so it is not part of the button's text: the visible
    // label stays "Search", the same as its accessible name (WCAG 2.5.3, Label in Name).
    if (kbdRef.current)
      kbdRef.current.dataset.hint = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";
    function onKey(event: globalThis.KeyboardEvent) {
      const key = event.key.toLowerCase();
      const typing = (event.target as HTMLElement | null)?.closest?.(
        "input, textarea, select, [contenteditable='true']",
      );
      const combo = key === "k" && (event.metaKey || event.ctrlKey);
      const slash = key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey;
      if (combo || slash) {
        event.preventDefault();
        setDrop(false);
        openPalette(true);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openPalette, setDrop]);

  // ---- menu
  const closeMenu = useCallback((returnFocus = true) => {
    setMenuOpen(false);
    if (returnFocus) menuButtonRef.current?.focus({ preventScroll: true });
  }, []);
  function toggleMenu() {
    if (menuOpen) {
      closeMenu(false);
      return;
    }
    startMenu(() => {
      setMenuEver(true);
      setMenuOpen(true);
    });
  }

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }
    const wide = window.matchMedia(WIDE);
    const onWide = () => {
      if (wide.matches) setMenuOpen(false);
    };
    // The page behind a full-screen menu must not be reachable by Tab or a screen reader.
    const outside = Array.from(
      document.querySelectorAll<HTMLElement>("body > main, body > footer, body > nav, body > section"),
    );
    outside.forEach((el) => el.setAttribute("inert", ""));
    // Lets the bottom dock and other fixed pieces step out of the way (styles/dock.css).
    document.documentElement.dataset.menuOpen = "";
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      outside.forEach((el) => el.removeAttribute("inert"));
      delete document.documentElement.dataset.menuOpen;
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [menuOpen, closeMenu]);

  const jump = links.map((l) => ({ id: l.id, label: l.label, href: l.href }));

  return (
    <>
      <div
        className="hdr-bar"
        ref={barRef}
        data-cta={joinHref ? "" : undefined}
        onPointerOver={onPointerOver}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        <span className="hdr-progress" ref={progressRef} aria-hidden="true" />

        <div className="hdr-in">
          <div className="hdr-left">
            {hasMenu ? (
              <button
                type="button"
                ref={menuButtonRef}
                className="hdr-ico hdr-menu"
                aria-expanded={menuOpen}
                aria-controls="hdr-sheet"
                data-pending={menuPending ? "" : undefined}
                onPointerEnter={loadMenu}
                onPointerDown={loadMenu}
                onFocus={loadMenu}
                onClick={toggleMenu}
              >
                <span className="sr-only">{menuOpen ? copy.closeMenu : copy.menu}</span>
                <span className="hdr-bars" aria-hidden="true">
                  <i />
                  <i />
                </span>
              </button>
            ) : null}
            {nav}
          </div>

          {logo}

          <div className="hdr-right">
            <button
              type="button"
              ref={searchButtonRef}
              className="hdr-search hdr-ico"
              aria-label={copy.search}
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+K Meta+K /"
              onPointerEnter={loadPalette}
              onPointerDown={loadPalette}
              onFocus={loadPalette}
              onClick={() => openPalette(false, searchButtonRef.current)}
            >
              {searchIcon}
              <span className="lbl">{copy.search}</span>
              <kbd ref={kbdRef} aria-hidden="true" data-hint="Ctrl K" />
            </button>
            {cta}
          </div>
        </div>

        {mega}
      </div>

      <Suspense fallback={null}>
        {hasMenu && menuEver ? (
          <MenuSheet
            id="hdr-sheet"
            open={menuOpen}
            links={links}
            current={current}
            copy={copy}
            joinHref={joinHref}
            accountHref={accountHref}
            adminAccountHref={adminAccountHref}
            ownAreas={ownAreas}
            signInHref={signInHref}
            craftHref={craftHref}
            craftBase={craftBase}
            onNavigate={() => closeMenu(false)}
            onSearch={() => openPalette(false, menuButtonRef.current)}
          />
        ) : null}

        {palette ? (
          <SearchPalette
            instant={palette.instant}
            initialQuery={palette.query}
            copy={copy}
            suggestions={suggestions}
            popular={popular}
            jump={jump}
            searchHref={searchHref}
            onClose={closePalette}
          />
        ) : null}
      </Suspense>

      <Suspense fallback={null}>
        <PathWatcher onPath={setPath} />
      </Suspense>
    </>
  );
}
