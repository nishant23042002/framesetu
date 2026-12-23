"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ArrowRightIcon } from "@/components/ui/icons";

export type StyleCardData = {
  slug: string;
  name: string;
  family: "photo" | "beauty";
  art: string;
  href?: string;
  /** Three feel-words for the style, already in the page language, for the "all at once" layout. */
  words?: string;
  /** Light, contrast and warmth, 1 to 5. */
  tone?: [number, number, number];
};

type Layout = "strip" | "all";

// The chosen layout is remembered on this device. It is read through useSyncExternalStore so the server
// and the first client render agree (the strip), and the saved choice takes over right after.
const LAYOUT_KEY = "framesetu.styles.layout";
const layoutListeners = new Set<() => void>();
function subscribeLayout(listener: () => void) {
  layoutListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    layoutListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
function readLayout(): Layout {
  try {
    return window.localStorage.getItem(LAYOUT_KEY) === "all" ? "all" : "strip";
  } catch {
    return "strip";
  }
}
function saveLayout(next: Layout) {
  try {
    window.localStorage.setItem(LAYOUT_KEY, next);
  } catch {
    /* private mode: the choice just lasts until the page is closed */
  }
  layoutListeners.forEach((l) => l());
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Stacked layout: scrolls so the row that is opening ends up just under the header. Where the row will end up is
 * worked out from the finished layout (the row's number of rows above it, all closed), so the scroll can start
 * at once and glides while the rows resize, instead of following the rows as they move.
 */
function scrollRowToTop(strip: HTMLElement, index: number, instant: boolean) {
  const rows = strip.querySelectorAll<HTMLElement>(":scope > li");
  const closed = Array.from(rows).find((r) => !r.classList.contains("on"))?.offsetHeight ?? 60;
  const gap = Number.parseFloat(getComputedStyle(strip).rowGap) || 8;
  const stripTop = strip.getBoundingClientRect().top + window.scrollY;
  const header = 60 + 14; // the phone header and a little air
  window.scrollTo({
    top: Math.max(0, stripTop + index * (closed + gap) - header),
    behavior: instant ? "auto" : "smooth",
  });
}

/** Without a browse page yet, the button previews the style's card in the hero deck, at the top of the page. */
function previewInDeck(slug: string) {
  window.dispatchEvent(new CustomEvent("framesetu:style-preview", { detail: slug }));
  document.getElementById("top")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** The pointer's place on a tile, for the soft light that follows it. */
function trackLight(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
  e.currentTarget.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
}

/**
 * "Discover by style": a film strip. Every style of one family stands side by side as a tall panel; the
 * chosen one opens wide to show its name and button while the others close to narrow strips with their
 * names up the side. Point at a panel (after a short pause, so passing over it does nothing), tap it, or
 * move with the arrow keys. A switch chooses between the two families. Below 600px the strip stands on end:
 * the names are rows and the chosen row opens into a tall card that scrolls up under the header. The button
 * goes to the style's browse page when that page exists (the discover switch is on); until then it previews
 * the matching card in the hero deck.
 *
 * A second layout, "All at once", lays every style of the family out together as a contact sheet: picture,
 * name, three feel-words and light / contrast / warmth bars, nothing to open. The toggle beside the family
 * switch moves between the two, and the choice is remembered.
 */
export function StylesRow({
  styles,
  copy,
}: {
  styles: StyleCardData[];
  copy: {
    families: string;
    photo: string;
    beauty: string;
    explore: string;
    preview: string;
    previewCaption: string;
    photoShort: string;
    beautyShort: string;
    layout: string;
    layoutStrip: string;
    layoutAll: string;
    light: string;
    contrast: string;
    warmth: string;
  };
}) {
  const hasPhoto = styles.some((s) => s.family === "photo");
  const hasBeauty = styles.some((s) => s.family === "beauty");
  const [family, setFamily] = useState<"photo" | "beauty">(hasPhoto ? "photo" : "beauty");
  const [pick, setPick] = useState(0);
  const layout = useSyncExternalStore(subscribeLayout, readLayout, () => "strip" as Layout);
  const listRef = useRef<HTMLUListElement>(null);
  const timer = useRef<number | undefined>(undefined);

  const shown = styles.filter((s) => s.family === family);
  const index = Math.min(pick, Math.max(shown.length - 1, 0));
  const familyLabel = family === "photo" ? copy.photo : copy.beauty;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (shown.length === 0) return null;

  const stacked = () => window.matchMedia("(max-width: 599px)").matches;
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Chooses a style. On the stacked layout the opened row also scrolls up to just under the header. */
  function choose(i: number) {
    if (i === index) return;
    setPick(i);
    if (stacked() && listRef.current) scrollRowToTop(listRef.current, i, calm());
  }

  function onKey(e: KeyboardEvent<HTMLUListElement>) {
    const n = shown.length;
    let to = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") to = (index + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = (index - 1 + n) % n;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    if (to < 0) return;
    e.preventDefault();
    const rows = listRef.current?.querySelectorAll<HTMLElement>("li") ?? [];
    choose(to);
    rows[to]?.querySelector<HTMLElement>(".fs-hit")?.focus({ preventScroll: true });
  }

  return (
    <div className="fs">
      <div className="sx-bar">
        {hasPhoto && hasBeauty ? (
          <div
            className="sx-fam"
            role="group"
            aria-label={copy.families}
            style={{ "--on": family === "photo" ? 0 : 1 } as CSSProperties}
          >
            <span className="sx-thumb" aria-hidden="true" />
            <button
              type="button"
              aria-pressed={family === "photo"}
              aria-label={copy.photo}
              onClick={() => {
                setFamily("photo");
                setPick(0);
              }}
            >
              <span className="sx-long">{copy.photo}</span>
              <span className="sx-short">{copy.photoShort}</span>
            </button>
            <button
              type="button"
              aria-pressed={family === "beauty"}
              aria-label={copy.beauty}
              onClick={() => {
                setFamily("beauty");
                setPick(0);
              }}
            >
              <span className="sx-long">{copy.beauty}</span>
              <span className="sx-short">{copy.beautyShort}</span>
            </button>
          </div>
        ) : null}

        <div
          className="sx-lay"
          role="group"
          aria-label={copy.layout}
          style={{ "--on": layout === "strip" ? 0 : 1 } as CSSProperties}
        >
          <span className="sx-thumb" aria-hidden="true" />
          <button
            type="button"
            aria-pressed={layout === "strip"}
            aria-label={copy.layoutStrip}
            title={copy.layoutStrip}
            onClick={() => saveLayout("strip")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <rect x="3" y="5" width="3" height="14" rx="1.5" />
              <rect x="8" y="5" width="8" height="14" rx="2" />
              <rect x="18" y="5" width="3" height="14" rx="1.5" />
            </svg>
            <span className="sx-lay-t">{copy.layoutStrip}</span>
          </button>
          <button
            type="button"
            aria-pressed={layout === "all"}
            aria-label={copy.layoutAll}
            title={copy.layoutAll}
            onClick={() => saveLayout("all")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <rect x="4" y="4" width="7" height="7" rx="2" />
              <rect x="13" y="4" width="7" height="7" rx="2" />
              <rect x="4" y="13" width="7" height="7" rx="2" />
              <rect x="13" y="13" width="7" height="7" rx="2" />
            </svg>
            <span className="sx-lay-t">{copy.layoutAll}</span>
          </button>
        </div>
      </div>

      {layout === "strip" ? (
        <>
          <ul className="fs-strip" ref={listRef} aria-label={familyLabel} onKeyDown={onKey} key={family}>
            {shown.map((s, i) => {
              const on = i === index;
              return (
                <li
                  key={s.slug}
                  className={on ? "fs-p on" : "fs-p"}
                  onPointerEnter={(e) => {
                    // Pointing opens a panel only after a short pause, and only when the strip is a row.
                    if (e.pointerType !== "mouse" || stacked() || on) return;
                    window.clearTimeout(timer.current);
                    timer.current = window.setTimeout(() => setPick(i), 90);
                  }}
                  onPointerLeave={() => window.clearTimeout(timer.current)}
                >
                  <div className="fs-art" style={{ background: s.art }} />
                  <span className="fs-scrim" aria-hidden="true" />
                  <span className="fs-no" aria-hidden="true">
                    {pad(i + 1)}
                  </span>
                  <span className="fs-vn" aria-hidden="true">
                    {s.name}
                  </span>
                  <button
                    type="button"
                    className="fs-hit"
                    aria-pressed={on}
                    aria-label={s.name}
                    onClick={() => choose(i)}
                  />
                  <div className="fs-info">
                    <p className="fs-k">
                      {familyLabel} · {pad(i + 1)} / {pad(shown.length)}
                    </p>
                    <h3 className="fs-name">{s.name}</h3>
                    {s.href ? (
                      <Link
                        className="fs-cta"
                        href={s.href}
                        tabIndex={on ? 0 : -1}
                        aria-label={`${s.name}. ${copy.explore}`}
                      >
                        {copy.explore}
                        <ArrowRightIcon aria-hidden="true" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="fs-cta"
                        tabIndex={on ? 0 : -1}
                        aria-label={copy.preview.replace("{name}", s.name)}
                        onClick={() => previewInDeck(s.slug)}
                      >
                        {copy.previewCaption}
                        <ArrowRightIcon aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="sr-only" role="status" aria-live="polite">
            {shown[index]?.name}
          </p>
        </>
      ) : (
        <ul
          className={`fx-grid fx-c${shown.length % 4 === 0 ? 4 : shown.length % 3 === 0 ? 3 : 4}`}
          aria-label={familyLabel}
          key={family}
        >
          {shown.map((s, i) => {
            const tones: [string, number | undefined][] = [
              [copy.light, s.tone?.[0]],
              [copy.contrast, s.tone?.[1]],
              [copy.warmth, s.tone?.[2]],
            ];
            const inner = (
              <>
                <span className="fx-art">
                  <span className="fx-pic" style={{ background: s.art }} />
                  <span className="fx-no" aria-hidden="true">
                    {pad(i + 1)}
                  </span>
                  <span className="fx-go" aria-hidden="true">
                    <ArrowRightIcon aria-hidden="true" />
                  </span>
                </span>
                <span className="fx-cap">
                  <span className="fx-name">{s.name}</span>
                  {s.words ? <span className="fx-words">{s.words}</span> : null}
                  {s.tone ? (
                    <span className="fx-tone" aria-hidden="true">
                      {tones.map(([label, v]) => (
                        <span className="fx-row" key={label}>
                          <span className="fx-lab">{label}</span>
                          <span className="fx-track">
                            <span className="fx-fill" style={{ "--v": (v ?? 0) / 5 } as CSSProperties} />
                          </span>
                        </span>
                      ))}
                    </span>
                  ) : null}
                </span>
              </>
            );
            return (
              <li
                key={s.slug}
                className="fx-t"
                style={{ "--i": i } as CSSProperties}
                onPointerMove={trackLight}
              >
                {s.href ? (
                  <Link className="fx-hit" href={s.href}>
                    {inner}
                    <span className="sr-only">{copy.explore}</span>
                  </Link>
                ) : (
                  <button type="button" className="fx-hit" onClick={() => previewInDeck(s.slug)}>
                    {inner}
                    <span className="sr-only">{copy.previewCaption}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
