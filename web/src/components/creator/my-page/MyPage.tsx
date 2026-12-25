"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { savePageLayoutAction, setPageVisibleAction } from "@/app/[lang]/(portal)/creator/actions";
import { moveSection, SECTION_NAMES, type PageLayout, type PageSection } from "@/lib/creators/page-layout";
import { CoverPicker } from "./CoverPicker";
import { PagePreview } from "./PagePreview";
import { PARTS, type Preview } from "./parts";
import { useSlide } from "./useSlide";

type Drag = { from: number; to: number; dy: number; height: number; tops: number[]; heights: number[]; startY: number; moved: boolean };
type Toast = { text: string; undo?: PageLayout; bad?: boolean };

const icon = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, focusable: false } as const;
const Chevron = () => (
  <svg {...icon} className="mp-chev" width="18" height="18">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

/**
 * "My page": the public page as a list, top to bottom, beside a preview of it. Tap a part to change what is in
 * it. A part with something in it can be hidden; "Change order" turns the same list into one you can rearrange.
 * Every change is saved at once, and can be undone.
 */
export function MyPage({
  preview,
  layout: initial,
  summaries,
  filled,
  links,
  viewPath,
  photos,
  coverId,
  canPause,
  paused,
}: {
  preview: Preview;
  layout: PageLayout;
  summaries: Record<PageSection, string>;
  filled: Record<PageSection, boolean>;
  /** Localised addresses for the editors. */
  links: { edit: Record<PageSection, string>; logo: string; name: string; photos: string };
  viewPath: string | null;
  photos: { id: string; alt: string; thumb: string }[];
  coverId: string | null;
  canPause: boolean;
  paused: boolean;
}) {
  const [layout, setLayout] = useState(initial);
  const saved = useRef(initial);
  const [ordering, setOrdering] = useState(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [focus, setFocus] = useState<PageSection | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const live = useRef<Drag | null>(null);
  const skipSlide = useRef(false);
  const list = useRef<HTMLOListElement>(null);
  const [, start] = useTransition();
  useSlide(list, `${layout.order.join()}|${ordering}`, skipSlide);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  function save(next: PageLayout, text: string, canUndo = true) {
    const before = layout;
    setLayout(next);
    setToast({ text, undo: canUndo ? before : undefined });
    start(async () => {
      const r = await savePageLayoutAction(next);
      if (r.ok) saved.current = next;
      else {
        setLayout(saved.current);
        setToast({ text: r.error, bad: true });
      }
    });
  }

  function move(from: number, to: number, keep?: string) {
    const order = moveSection(layout.order, from, to);
    const name = layout.order[from]!;
    if (order[from] === name) return;
    // Draw first, then give the pressed control its focus back.
    flushSync(() => save({ ...layout, order }, `${SECTION_NAMES[name]} is now number ${to + 1}`));
    if (keep) {
      const row = list.current?.querySelector<HTMLElement>(`[data-flip="${name}"]`);
      const button = row?.querySelector<HTMLButtonElement>(`[data-move="${keep}"]`);
      // At the top or bottom that arrow is off, so the other one takes the focus.
      (button && !button.disabled ? button : row?.querySelector<HTMLButtonElement>("[data-move]:not(:disabled)"))?.focus();
    }
  }

  const toggle = (name: PageSection) => {
    const hide = !layout.hidden.includes(name);
    const hidden = hide ? [...layout.hidden, name] : layout.hidden.filter((s) => s !== name);
    save({ ...layout, hidden }, hide ? `${SECTION_NAMES[name]} is hidden from customers` : `${SECTION_NAMES[name]} is shown again`);
  };

  // ---- dragging: the row follows the finger and the others step aside ----
  function down(e: React.PointerEvent<HTMLButtonElement>, from: number) {
    if (e.button !== 0) return;
    const rows = Array.from(list.current?.children ?? []) as HTMLElement[];
    live.current = { from, to: from, dy: 0, height: rows[from]!.offsetHeight, tops: rows.map((r) => r.offsetTop), heights: rows.map((r) => r.offsetHeight), startY: e.pageY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drift(e: React.PointerEvent<HTMLButtonElement>) {
    const d = live.current;
    if (!d) return;
    const dy = e.pageY - d.startY;
    if (!d.moved && Math.abs(dy) < 5) return;
    const middle = d.tops[d.from]! + d.height / 2 + dy;
    let to = d.from;
    d.tops.forEach((top, i) => {
      const centre = top + d.heights[i]! / 2;
      if (i > d.from && middle > centre) to = Math.max(to, i);
      if (i < d.from && middle < centre) to = Math.min(to, i);
    });
    live.current = { ...d, dy, to, moved: true };
    setDrag(live.current);
    // Near the top or the bottom bar, the page scrolls along.
    if (e.clientY < 80) window.scrollBy(0, -10);
    else if (e.clientY > window.innerHeight - 110) window.scrollBy(0, 10);
  }
  function drop(cancelled: boolean) {
    const d = live.current;
    live.current = null;
    setDrag(null);
    if (!d?.moved || cancelled) return;
    skipSlide.current = true;
    move(d.from, d.to);
  }
  const shift = (i: number): string | undefined => {
    if (!drag) return undefined;
    if (i === drag.from) return `translateY(${drag.dy}px)`;
    if (i > drag.from && i <= drag.to) return `translateY(${-drag.height}px)`;
    if (i < drag.from && i >= drag.to) return `translateY(${drag.height}px)`;
    return undefined;
  };

  const shownParts = layout.order.filter((s) => filled[s] && !layout.hidden.includes(s));

  return (
    <div className="mp" data-tab={tab}>
      <header className="sx-head">
        <div>
          <h1>My page</h1>
          <p>This is what customers see, from top to bottom.</p>
        </div>
        {viewPath ? (
          // A full page load on purpose: the website has its own frame and styles.
          <a className="sx-btn sx-quiet" href={viewPath}>
            View live page
          </a>
        ) : null}
      </header>

      <div className="mp-tabs" role="group" aria-label="What to show">
        {(["edit", "preview"] as const).map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      <div className="mp-grid">
        <div className="mp-edit">
          <section className="sx-card mp-top" aria-labelledby="mp-top">
            <h2 id="mp-top">Top of your page</h2>
            <div className="mp-row">
              <span className="mp-tile mp-tile-wide" aria-hidden="true">
                {preview.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview.coverUrl} alt="" />
                ) : (
                  <svg {...icon} width="20" height="20">
                    <path d={PARTS.portfolio.icon} />
                  </svg>
                )}
              </span>
              <span className="mp-words">
                <b>Cover photo</b>
                <small>The first thing customers see</small>
              </span>
              <CoverPicker photos={photos} coverId={coverId} photosHref={links.photos} />
            </div>
            <Link className="mp-row" href={links.logo}>
              <span className="mp-tile" aria-hidden="true">
                {preview.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview.logoUrl} alt="" />
                ) : (
                  <svg {...icon} width="20" height="20">
                    <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1.5-4 13.5-4 15 0" />
                  </svg>
                )}
              </span>
              <span className="mp-words">
                <b>Photo or logo</b>
                <small>{preview.logoUrl ? "Added" : "Add one so customers recognise you"}</small>
              </span>
              <Chevron />
            </Link>
            <Link className="mp-row" href={links.name}>
              <span className="mp-tile" aria-hidden="true">
                <svg {...icon} width="20" height="20">
                  <path d="M5 7V5h14v2M12 5v14M9 19h6" />
                </svg>
              </span>
              <span className="mp-words">
                <b>Name and starting price</b>
                <small>{[preview.name, preview.price ?? "no price yet"].join(", ")}</small>
              </span>
              <Chevron />
            </Link>
          </section>

          <section className="sx-card mp-parts" aria-labelledby="mp-parts">
            <div className="mp-parts-head">
              <div>
                <h2 id="mp-parts">The rest of your page</h2>
                <p>{ordering ? "Drag a part, or use the arrows." : "Tap a part to change it."}</p>
              </div>
              <button type="button" className={`sx-btn ${ordering ? "sx-primary" : "sx-tint"}`} aria-pressed={ordering} onClick={() => setOrdering((o) => !o)}>
                {ordering ? "Done" : "Change order"}
              </button>
            </div>
            <ol ref={list} data-ordering={ordering ? "" : undefined} data-dragging={drag ? "" : undefined}>
              {layout.order.map((name, i) => {
                const hidden = layout.hidden.includes(name);
                const empty = !filled[name];
                const title = SECTION_NAMES[name];
                return (
                  <li
                    key={name}
                    data-flip={name}
                    data-hidden={hidden && !empty ? "" : undefined}
                    data-empty={empty ? "" : undefined}
                    data-lifted={drag?.from === i ? "" : undefined}
                    style={{ transform: shift(i) }}
                    onMouseEnter={() => setFocus(name)}
                    onMouseLeave={() => setFocus(null)}
                    onFocus={() => setFocus(name)}
                  >
                    {ordering ? (
                      <>
                        <button
                          type="button"
                          className="mp-grip"
                          aria-label={`Drag ${title}`}
                          onPointerDown={(e) => down(e, i)}
                          onPointerMove={drift}
                          onPointerUp={() => drop(false)}
                          onPointerCancel={() => drop(true)}
                        >
                          <svg {...icon} width="20" height="20" strokeWidth="2.6">
                            <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
                          </svg>
                        </button>
                        <span className="mp-words">
                          <b>{title}</b>
                        </span>
                        <button type="button" className="mp-arrow" data-move="up" aria-label={`Move ${title} up`} disabled={i === 0} onClick={() => move(i, i - 1, "up")}>
                          <svg {...icon} width="20" height="20">
                            <path d="M12 19V6M6.5 11.5L12 6l5.5 5.5" />
                          </svg>
                        </button>
                        <button type="button" className="mp-arrow" data-move="down" aria-label={`Move ${title} down`} disabled={i === layout.order.length - 1} onClick={() => move(i, i + 1, "down")}>
                          <svg {...icon} width="20" height="20">
                            <path d="M12 5v13M6.5 12.5L12 18l5.5-5.5" />
                          </svg>
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="mp-tile" aria-hidden="true">
                          <svg {...icon} width="20" height="20">
                            <path d={PARTS[name].icon} />
                          </svg>
                        </span>
                        <Link className="mp-words mp-open" href={links.edit[name]}>
                          <b>{title}</b>
                          <small>{empty ? PARTS[name].invite : summaries[name]}</small>
                        </Link>
                        {empty ? (
                          <span className="mp-add" aria-hidden="true">
                            Add
                          </span>
                        ) : (
                          <button type="button" className="mp-vis" data-on={hidden ? undefined : ""} aria-label={hidden ? `Hidden. Show ${title}` : `Shown. Hide ${title}`} onClick={() => toggle(name)}>
                            <svg {...icon} width="17" height="17">
                              <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
                              <circle cx="12" cy="12" r="2.8" />
                              {hidden ? <path d="M4 4l16 16" /> : null}
                            </svg>
                            <span>{hidden ? "Hidden" : "Shown"}</span>
                          </button>
                        )}
                        <Chevron />
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="mp-hint">Parts you have not filled in are left out of your page.</p>
          </section>

          {canPause ? <Pause paused={paused} /> : null}
        </div>

        <aside className="mp-stage">
          <p>{paused ? "Hidden from customers right now" : viewPath ? "Preview of your live page" : "Preview. Not on the website yet"}</p>
          <PagePreview data={preview} parts={shownParts} focus={focus} />
        </aside>
      </div>

      <div className="mp-toast-spot" role="status">
        {toast ? (
          <div className="mp-toast" data-bad={toast.bad ? "" : undefined} key={toast.text}>
            <span>{toast.text}</span>
            {toast.undo ? (
              <button type="button" onClick={() => save(toast.undo!, "Change undone", false)}>
                Undo
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Taking the whole page off the website for a while: asked twice, because customers stop seeing it at once. */
function Pause({ paused }: { paused: boolean }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const set = (visible: boolean) =>
    start(async () => {
      const r = await setPageVisibleAction(visible);
      setError(r.ok ? "" : r.error);
      if (r.ok) setAsking(false);
    });

  return (
    <section className="sx-card mp-pause" aria-labelledby="mp-pause">
      <div>
        <h2 id="mp-pause">{paused ? "Your whole page is hidden" : "Taking a break?"}</h2>
        <p>{paused ? "Customers cannot open it. Nothing is deleted." : asking ? "Customers will stop seeing your page straight away." : "Hide your whole page and bring it back when you like."}</p>
      </div>
      <div className="mp-pause-act">
        {paused ? (
          <button type="button" className="sx-btn sx-gold" disabled={busy} onClick={() => set(true)}>
            Show my page
          </button>
        ) : asking ? (
          <>
            <button type="button" className="sx-btn sx-primary" disabled={busy} onClick={() => set(false)}>
              Yes, hide it
            </button>
            <button type="button" className="sx-btn sx-quiet" onClick={() => setAsking(false)}>
              Keep it live
            </button>
          </>
        ) : (
          <button type="button" className="sx-btn sx-quiet" onClick={() => setAsking(true)}>
            Hide my page
          </button>
        )}
      </div>
      {error ? <p role="alert">{error}</p> : null}
    </section>
  );
}
