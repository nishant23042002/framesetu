"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { buttonClass } from "@/components/ui/Button";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CloseIcon,
  PinIcon,
  VerifiedIcon,
} from "@/components/ui/icons";
import { toggleShortlist, useShortlist } from "@/lib/shortlist/store";
import { SaveButton } from "./SaveButton";
import { useExplore } from "./ExploreContext";

export type FeedTileData = {
  id: string;
  creatorId: string;
  creatorName: string;
  categorySlug: string;
  service: string;
  town: string | null;
  aspect: string;
  art: string;
  isDemo: boolean;
  role: string;
  badge: string;
};

export type FeedCopy = {
  filter: string;
  all: string;
  /** Templates keep their {placeholders}. */
  open: string;
  save: string;
  remove: string;
  seeAll: string;
  peek: string;
  close: string;
  viewProfile: string;
  saveButton: string;
  removeButton: string;
  demo: string;
  more: string;
  prev: string;
  next: string;
  /** "{n} of {total}" */
  count: string;
  /** "Show {service} by {creator}" */
  jump: string;
};

const fill = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/**
 * Every work is a portrait rectangle, so a photograph is shown in a real photo shape and never as a small
 * square. A shape that is already portrait is kept (so the works stay different heights); a square or a wide
 * one is given one of four portrait shapes, chosen by its place in the whole feed so it does not change when
 * the filter does. A picture uploaded later is cropped to this shape.
 */
const PORTRAITS = [0.78, 0.7, 0.75, 0.667];
function portraitRatio(aspect: string, index: number): number {
  const [w, h] = aspect.split("/").map((n) => Number.parseFloat(n));
  const r = w && h ? w / h : 0.8;
  if (r > 0.84) return PORTRAITS[index % PORTRAITS.length] as number;
  return Math.max(r, 0.62);
}

/**
 * How many works the grid shows before "Show more work": 6 from 901px (three columns), 8 from 1200px (four
 * columns; the stylesheet hides the rest the same way). Below 901px the works are a rail that shows them all,
 * so 0 means no button. The server draws no button; the browser adds it once it knows the width.
 */
function subscribeWidth(listener: () => void) {
  const queries = [window.matchMedia("(min-width: 901px)"), window.matchMedia("(min-width: 1200px)")];
  queries.forEach((q) => q.addEventListener("change", listener));
  return () => queries.forEach((q) => q.removeEventListener("change", listener));
}
function gridCap(): number {
  if (window.matchMedia("(min-width: 1200px)").matches) return 8;
  if (window.matchMedia("(min-width: 901px)").matches) return 6;
  return 0;
}

/**
 * Inspiration feed. A filter bar by category (a sliding thumb, with a count on each), a masonry of works
 * that each lead to exactly one creator (every work keeps its own shape, so a photograph is never cropped
 * to fit a grid), and a work viewer: a native dialog (it traps focus, closes on Escape and gives focus back
 * to the work) that you can step through with the arrows, the arrow keys, a swipe or the strip of next works.
 * The pictures are generated placeholder art and every work carries a "Demo data" label while the creators
 * are demo creators. "See all work" and "View creator profile" appear only when the browse pages exist (the
 * discover switch is on).
 */
export function Feed({
  tiles,
  chips,
  copy,
  discoverHref,
  profileHrefs,
}: {
  tiles: FeedTileData[];
  chips: { slug: string; label: string }[];
  copy: FeedCopy;
  /** Address of "See all work", or undefined while it does not exist. */
  discoverHref?: string;
  /** Each creator's page address, by creator id. A plain object: it crosses from the server. */
  profileHrefs?: Record<string, string>;
}) {
  const { category: filter, setCategory: setFilter } = useExplore();
  const [peekId, setPeekId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const swipe = useRef({ x: 0, y: 0, on: false });
  const list = useShortlist();
  const cap = useSyncExternalStore(subscribeWidth, gridCap, () => 0);

  // Every time the filter changes the works arrive again, one after another (not on the first draw).
  const [seen, setSeen] = useState(filter);
  const [swaps, setSwaps] = useState(0);
  if (seen !== filter) {
    setSeen(filter);
    setSwaps((n) => n + 1);
  }

  const ratios = useMemo(
    () => new Map(tiles.map((t, i) => [t.id, portraitRatio(t.aspect, i)] as const)),
    [tiles],
  );
  const labelOf = (slug: string) => chips.find((c) => c.slug === slug)?.label ?? "";
  const shown = tiles.filter((t) => filter === "all" || t.categorySlug === filter);
  const peekIndex = shown.findIndex((t) => t.id === peekId);
  const peek = peekIndex >= 0 ? (shown[peekIndex] as FeedTileData) : null;
  const counts = new Map<string, number>([["all", tiles.length]]);
  for (const t of tiles) counts.set(t.categorySlug, (counts.get(t.categorySlug) ?? 0) + 1);

  // The thumb under the pressed filter: measured here, drawn by transform and width in the stylesheet.
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const place = (smooth: boolean) => {
      const on = bar.querySelector<HTMLElement>('button[aria-pressed="true"]');
      if (!on) return;
      bar.style.setProperty("--ix", `${on.offsetLeft}px`);
      bar.style.setProperty("--iw", `${on.offsetWidth}px`);
      bar.dataset.ready = "";
      const left = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
      if (bar.scrollWidth > bar.clientWidth) {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        bar.scrollTo({ left, behavior: smooth && !calm ? "smooth" : "auto" });
      }
    };
    place(false);
    const observer = new ResizeObserver(() => place(false));
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const bar = barRef.current;
    const on = bar?.querySelector<HTMLElement>('button[aria-pressed="true"]');
    if (!bar || !on) return;
    bar.style.setProperty("--ix", `${on.offsetLeft}px`);
    bar.style.setProperty("--iw", `${on.offsetWidth}px`);
    if (bar.scrollWidth > bar.clientWidth) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      bar.scrollTo({
        left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2,
        behavior: calm ? "auto" : "smooth",
      });
    }
  }, [filter]);

  // The progress line under the rail (phones and tablets): its length is the share of the works in view, its
  // place is how far along you are. Set straight on the element so scrolling never re-draws the page.
  const syncRail = () => {
    const rail = railRef.current;
    const line = lineRef.current;
    if (!rail || !line) return;
    const room = rail.scrollWidth - rail.clientWidth;
    const share = rail.scrollWidth > 0 ? rail.clientWidth / rail.scrollWidth : 1;
    const along = room > 0 ? rail.scrollLeft / room : 0;
    line.style.setProperty("--pw", String(Math.min(1, share)));
    line.style.setProperty("--tx", String(share > 0 ? (along * (1 - share) * 100) / share : 0));
  };
  useEffect(() => {
    syncRail();
    const rail = railRef.current;
    if (!rail) return;
    const observer = new ResizeObserver(syncRail);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [swaps, filter]);

  // While the viewer is open the page behind it does not scroll.
  const viewing = peek !== null;
  useEffect(() => {
    if (!viewing) return;
    const root = document.documentElement;
    root.classList.add("scroll-locked");
    return () => root.classList.remove("scroll-locked");
  }, [viewing]);

  function open(id: string) {
    setPeekId(id);
    // The dialog element is rendered once a work is chosen; open it on the next frame.
    requestAnimationFrame(() => dialogRef.current?.showModal());
  }
  function close() {
    dialogRef.current?.close();
  }
  function step(delta: number) {
    if (peekIndex < 0 || shown.length < 2) return;
    const next = shown[(peekIndex + delta + shown.length) % shown.length] as FeedTileData;
    setPeekId(next.id);
  }
  function onDialogKey(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  }
  function onSwipeStart(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === "mouse") return;
    swipe.current = { x: e.clientX, y: e.clientY, on: true };
  }
  function onSwipeEnd(e: PointerEvent<HTMLElement>) {
    const s = swipe.current;
    if (!s.on) return;
    s.on = false;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 48 && Math.abs(dy) < 70) step(dx < 0 ? 1 : -1);
  }
  // A soft light that follows the mouse over the work under it (a mouse only; set on that one work).
  function onGridMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const tile = (e.target as HTMLElement).closest<HTMLElement>(".tile");
    if (!tile) return;
    const r = tile.getBoundingClientRect();
    tile.style.setProperty("--mx", `${e.clientX - r.left}px`);
    tile.style.setProperty("--my", `${e.clientY - r.top}px`);
  }

  const upcoming = peek
    ? Array.from(
        { length: Math.min(4, shown.length - 1) },
        (_, k) => shown[(peekIndex + 1 + k) % shown.length] as FeedTileData,
      )
    : [];
  const more = cap > 0 && !expanded && shown.length > cap;

  return (
    <>
      <div className="fbar-wrap">
        <div className="fbar" ref={barRef} role="group" aria-label={copy.filter}>
          <span className="fthumb" aria-hidden="true" />
          {[{ slug: "all", label: copy.all }, ...chips].map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={filter === c.slug}
              onClick={() => setFilter(c.slug)}
            >
              {c.label}
              <span className="fc" aria-hidden="true">
                {counts.get(c.slug) ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div
        className="mas"
        key={swaps}
        ref={railRef}
        data-swapped={swaps > 0 ? "" : undefined}
        data-open={expanded ? "" : undefined}
        onPointerMove={onGridMove}
        onScroll={syncRail}
      >
        {shown.map((t, i) => (
          <article key={t.id} className="tile" style={{ "--i": Math.min(i, 11) } as CSSProperties}>
            <div className="tile-frame" style={{ aspectRatio: String(ratios.get(t.id)) }}>
              <div className="tile-art" style={{ background: t.art }} />
              {t.isDemo ? <span className="demo-tag">{copy.demo}</span> : null}
            </div>
            <button
              type="button"
              className="tile-hit"
              aria-label={fill(copy.open, { service: t.service, creator: t.creatorName })}
              onClick={() => open(t.id)}
            />
            <SaveButton
              creator={{ id: t.creatorId, name: t.creatorName, art: t.art }}
              saveLabel={fill(copy.save, { name: t.creatorName })}
              removeLabel={fill(copy.remove, { name: t.creatorName })}
            />
            <div className="fcap">
              <div className="fcap-t">
                <span className="tcat">{labelOf(t.categorySlug)}</span>
                <b>{t.service}</b>
                <span className="tby">
                  <i className="av" aria-hidden="true">
                    {initials(t.creatorName)}
                  </i>
                  <span className="tname">
                    {t.creatorName}
                    {t.town ? <span className="ttown"> · {t.town}</span> : null}
                  </span>
                </span>
              </div>
              <span className="tgo" aria-hidden="true">
                <ArrowUpRightIcon />
              </span>
            </div>
          </article>
        ))}
      </div>

      <div className="rail-bar" ref={lineRef} aria-hidden="true">
        <span />
      </div>

      {more ? (
        <div className="feed-more">
          <button type="button" className={buttonClass("outline")} onClick={() => setExpanded(true)}>
            {copy.more}
          </button>
        </div>
      ) : null}

      {discoverHref ? (
        <div className="see-all">
          <Link className={buttonClass("outline")} href={discoverHref}>
            {copy.seeAll}
          </Link>
        </div>
      ) : null}

      {peek ? (
        <dialog
          ref={dialogRef}
          className="peek"
          data-lenis-prevent=""
          aria-label={copy.peek}
          onClose={() => setPeekId(null)}
          onKeyDown={onDialogKey}
          onClick={(e) => {
            if (e.target === dialogRef.current) close();
          }}
        >
          <button type="button" className="x" aria-label={copy.close} onClick={close}>
            <CloseIcon />
          </button>
          <div className="pk-grip" aria-hidden="true" />
          <div
            className="peek-art"
            style={{ "--ar": String(ratios.get(peek.id)) } as CSSProperties}
            onPointerDown={onSwipeStart}
            onPointerUp={onSwipeEnd}
            onPointerCancel={() => (swipe.current.on = false)}
          >
            <div className="peek-pic" key={peek.id} style={{ background: peek.art }} />
            {peek.isDemo ? <span className="demo-tag">{copy.demo}</span> : null}
            <span className="pk-count">{fill(copy.count, { n: peekIndex + 1, total: shown.length })}</span>
            {shown.length > 1 ? (
              <>
                <button
                  type="button"
                  className="pk-nav pk-prev"
                  aria-label={copy.prev}
                  onClick={() => step(-1)}
                >
                  <ArrowLeftIcon />
                </button>
                <button
                  type="button"
                  className="pk-nav pk-next"
                  aria-label={copy.next}
                  onClick={() => step(1)}
                >
                  <ArrowRightIcon />
                </button>
              </>
            ) : null}
          </div>
          <div className="peek-body" key={`b-${peek.id}`}>
            <p className="type-eyebrow">
              {labelOf(peek.categorySlug)} · {peek.service}
            </p>
            <h3>{peek.creatorName}</h3>
            <p className="pk-meta">
              {peek.role}
              {peek.town ? (
                <>
                  {" · "}
                  <PinIcon width={14} height={14} />
                  {peek.town}
                </>
              ) : null}
            </p>
            <p className="vb">
              <VerifiedIcon />
              {peek.badge}
            </p>
            <div className="peek-row">
              {profileHrefs?.[peek.creatorId] ? (
                <Link className={buttonClass("primary")} href={profileHrefs[peek.creatorId]!}>
                  {copy.viewProfile}
                </Link>
              ) : null}
              <button
                type="button"
                className={buttonClass("outline")}
                onClick={() => toggleShortlist({ id: peek.creatorId, name: peek.creatorName, art: peek.art })}
              >
                {list.some((i) => i.id === peek.creatorId) ? copy.removeButton : copy.saveButton}
              </button>
            </div>
            {upcoming.length > 0 ? (
              <ul className="pk-strip">
                {upcoming.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      style={{ background: u.art }}
                      aria-label={fill(copy.jump, { service: u.service, creator: u.creatorName })}
                      onClick={() => setPeekId(u.id)}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </dialog>
      ) : null}
    </>
  );
}
