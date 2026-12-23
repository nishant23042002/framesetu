"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ArrowLeftIcon, ArrowRightIcon, PinIcon } from "@/components/ui/icons";
import { dragProgress, decideRelease, poseAt } from "@/lib/deck/physics";
import { extendQueue, initialQueue, jumpTo, trimQueue, visibleStack } from "@/lib/deck/queue";

export type DeckCardData = {
  slug: string;
  name: string;
  chip: string;
  familyLabel: string;
  art: string;
  /** Where the round arrow goes; absent while the browse pages do not exist (the discover switch is off). */
  href?: string;
};

export type DeckCopy = {
  region: string;
  prev: string;
  next: string;
  goTo: string;
  styleLabel: string;
  /** "Show {name}", "{name}, style {n} of {total}" and "Explore {name} work" with the placeholders left in. */
  showStyle: string;
  status: string;
  explore: string;
};

const fill = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

const pad = (n: number) => String(n).padStart(2, "0");

function subscribeReducedMotion(listener: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", listener);
  return () => mq.removeEventListener("change", listener);
}
const reducedNow = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type DeckState = { queue: number[]; pos: number; ex: -1 | 1 };

/**
 * The hero style deck: a shuffled stack of style cards that behaves like a physical pile.
 * The top card follows the finger and tilts about its bottom edge; a release past 22% of the card
 * width or a flick over 0.6 px per ms flings it away (either way) and the next style rises; otherwise
 * it springs back with a small overshoot. Previous, Next, the tick row and the arrow keys do the same
 * without dragging. Only about five cards are in the page at a time (the one just dismissed, the top
 * card, the next two and one waiting out of sight). With reduced motion the fling is a quick fade.
 * The first cards come from the page variant, so the server HTML and the browser agree; every swipe
 * after that draws from a random queue (src/lib/deck/queue.ts).
 */
export function Deck({
  cards,
  variant,
  region,
  copy,
}: {
  cards: DeckCardData[];
  variant: number;
  region: string | null;
  copy: DeckCopy;
}) {
  const count = cards.length;
  const [state, setState] = useState<DeckState>(() => ({
    queue: initialQueue(count, variant),
    pos: 0,
    ex: -1,
  }));
  const [drag, setDrag] = useState<{ on: boolean; dx: number; width: number }>({
    on: false,
    dx: 0,
    width: 330,
  });
  const [snap, setSnap] = useState(false);
  const reduced = useSyncExternalStore(subscribeReducedMotion, reducedNow, () => false);

  const deckRef = useRef<HTMLDivElement>(null);
  const ticksRef = useRef<HTMLDivElement>(null);
  const gesture = useRef({
    active: false,
    startX: 0,
    lastX: 0,
    lastT: 0,
    vx: 0,
    moved: 0,
    width: 330,
    raf: 0,
    dx: 0,
    /** The style under the pointer when it went down on a card behind the top one (a tap brings it forward). */
    tapIndex: -1,
  });

  const advance = useCallback(
    (dir: -1 | 1) => {
      setSnap(false);
      setDrag((d) => ({ ...d, on: false, dx: 0 }));
      setState((s) => {
        const pos = s.pos + 1;
        const extended = extendQueue(s.queue, count, pos + 12, Math.random);
        const trimmed = trimQueue(extended, pos);
        return { queue: trimmed.queue, pos: trimmed.pos, ex: dir };
      });
    },
    [count],
  );

  const back = useCallback(() => {
    setSnap(false);
    setDrag((d) => ({ ...d, on: false, dx: 0 }));
    setState((s) => (s.pos > 0 ? { ...s, pos: s.pos - 1 } : s));
  }, []);

  const goTo = useCallback(
    (target: number) => {
      setSnap(false);
      setDrag((d) => ({ ...d, on: false, dx: 0 }));
      setState((s) => {
        if (s.queue[s.pos] === target) return s;
        const queue = jumpTo(s.queue, s.pos, target, count, Math.random);
        return { queue, pos: s.pos + 1, ex: -1 };
      });
    },
    [count],
  );

  useEffect(() => {
    const onPreview = (event: Event) => {
      const slug = (event as CustomEvent<string>).detail;
      const index = cards.findIndex((card) => card.slug === slug);
      if (index >= 0) goTo(index);
    };
    window.addEventListener("framesetu:style-preview", onPreview);
    return () => window.removeEventListener("framesetu:style-preview", onPreview);
  }, [cards, goTo]);

  // ---- pointer drag ----
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const g = gesture.current;
    g.active = true;
    g.startX = g.lastX = e.clientX;
    g.lastT = performance.now();
    g.vx = 0;
    g.moved = 0;
    g.dx = 0;
    const behind = (e.target as HTMLElement).closest<HTMLElement>("[data-behind]");
    g.tapIndex = behind ? Number(behind.dataset.index) : -1;
    g.width = (deckRef.current?.getBoundingClientRect().width ?? 380) * 0.82;
    setSnap(false);
    setDrag({ on: true, dx: 0, width: g.width });
  };
  // A very small tilt that follows the mouse over the pile (a mouse only, never while dragging).
  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    const el = deckRef.current;
    if (!el || e.pointerType !== "mouse" || gesture.current.active || reduced) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--tx", `${(px * 7).toFixed(2)}deg`);
    el.style.setProperty("--ty", `${(-py * 5).toFixed(2)}deg`);
  };
  const untilt = () => {
    deckRef.current?.style.setProperty("--tx", "0deg");
    deckRef.current?.style.setProperty("--ty", "0deg");
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    tilt(e);
    const g = gesture.current;
    if (!g.active) return;
    const now = performance.now();
    const dt = Math.max(1, now - g.lastT);
    g.vx = 0.7 * g.vx + 0.3 * ((e.clientX - g.lastX) / dt);
    g.lastX = e.clientX;
    g.lastT = now;
    g.moved = e.clientX - g.startX;
    g.dx = g.moved;
    if (!g.raf) {
      g.raf = requestAnimationFrame(() => {
        g.raf = 0;
        if (g.active) setDrag({ on: true, dx: g.dx, width: g.width });
      });
    }
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g.active) return;
    g.active = false;
    if (g.raf) {
      cancelAnimationFrame(g.raf);
      g.raf = 0;
    }
    const dx = e.type === "pointerup" ? e.clientX - g.startX : g.moved;
    // A tap (barely any movement) on a card peeking out behind the top one brings that card to the front.
    if (e.type === "pointerup" && g.tapIndex >= 0 && Math.abs(dx) < 6 && Math.abs(g.vx) < 0.3) {
      const target = g.tapIndex;
      g.tapIndex = -1;
      setSnap(false);
      setDrag((d) => ({ ...d, on: false, dx: 0 }));
      goTo(target);
      return;
    }
    const result = decideRelease(dx, g.vx, g.width);
    if (result.commit) advance(result.direction);
    else {
      setSnap(true);
      setDrag((d) => ({ ...d, on: false, dx: 0 }));
    }
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      advance(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      advance(-1);
    }
  };

  useEffect(() => {
    const g = gesture.current;
    return () => {
      if (g.raf) cancelAnimationFrame(g.raf);
    };
  }, []);

  const topNow = state.queue[state.pos] as number;
  useEffect(() => {
    const row = ticksRef.current;
    const tick = row?.children[topNow] as HTMLElement | undefined;
    if (!row || !tick) return;
    const left = tick.offsetLeft - row.clientWidth / 2 + tick.offsetWidth / 2;
    row.scrollTo({ left, behavior: reduced ? "auto" : "smooth" });
  }, [topNow, reduced]);

  if (count === 0) return null;

  const { queue, pos, ex } = state;
  const topIndex = queue[pos] as number;
  const top = cards[topIndex] as DeckCardData;
  const progress = drag.on ? dragProgress(drag.dx, drag.width) : 0;
  const transition = drag.on
    ? "none"
    : reduced
      ? "opacity 150ms linear"
      : snap
        ? "transform .5s cubic-bezier(.34,1.45,.64,1), opacity .3s ease"
        : "transform .6s cubic-bezier(.22,1,.36,1), opacity .45s ease";
  const r2 = (n: number) => Math.round(n * 100) / 100;

  const stack = visibleStack(queue, pos);

  return (
    <>
      <div className="hv">
        {/* A soft glow of the top card's own colours behind the pile; it changes with the card. */}
        <span className="hv-aura" key={top.slug} style={{ background: top.art }} aria-hidden="true" />
        {/* Fine lens rings behind the pile, with one small gold dot circling slowly. */}
        <svg className="hv-rings" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
          <circle cx="200" cy="200" r="112" />
          <circle cx="200" cy="200" r="152" />
          <circle cx="200" cy="200" r="192" />
          <circle cx="200" cy="200" r="172" className="dash" />
          <g className="orbit">
            <circle cx="352" cy="200" r="3.2" className="dot" />
          </g>
        </svg>
        <div
          ref={deckRef}
          className="deck"
          role="region"
          aria-roledescription="carousel"
          aria-label={copy.region}
          tabIndex={0}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={(e) => {
            onUp(e);
            untilt();
          }}
          onKeyDown={onKey}
        >
          <span className="deck-ground" aria-hidden="true" />
          {stack.map(({ index, rel }) => {
            const card = cards[index] as DeckCardData;
            const isTop = rel === 0;
            let x: string;
            let y: number;
            let scale: number;
            let rot: number;
            let op: number;
            let dim: number;
            let a: number;
            if (rel === -1) {
              x = reduced ? "0%" : `${ex * 130}%`;
              y = 0;
              scale = 1;
              rot = reduced ? 0 : ex * 14;
              op = 0;
              dim = 0;
              a = 1;
            } else if (rel === 0 && progress > 0) {
              const p0 = poseAt(0);
              x = `${drag.dx}px`;
              y = (p0[1] as number) + Math.abs(drag.dx) * 0.03;
              scale = 1;
              rot = Math.max(-14, Math.min(14, drag.dx * 0.05));
              op = 1 - Math.max(0, progress - 0.6) * 1.5;
              dim = 0;
              a = 0;
            } else {
              const place = rel - progress;
              const q = poseAt(place);
              x = `${r2(q[0] as number)}%`;
              y = q[1] as number;
              scale = q[2] as number;
              rot = q[3] as number;
              op = q[4] as number;
              dim = q[5] as number;
              a = Math.abs(Math.max(0, Math.min(3, place)));
            }
            const capOpacity = r2(Math.max(0, 1 - a * 1.8));
            return (
              <div
                key={index}
                className={isTop ? "dcard on" : "dcard"}
                aria-hidden={!isTop}
                data-behind={rel === 1 || rel === 2 ? "" : undefined}
                data-index={index}
                style={{
                  background: card.art,
                  transform: `translate3d(${x},${r2(y)}px,0) scale(${r2(scale)}) rotate(${r2(rot)}deg)`,
                  opacity: r2(Math.max(0, op)),
                  zIndex: rel === -1 ? 40 : Math.round(30 - Math.max(0, Math.min(3, rel - progress)) * 10),
                  transition,
                }}
              >
                <span className="dv" style={{ opacity: r2(1 - Math.min(1, a) * 0.65) }} />
                {isTop ? (
                  <span
                    className="dsheen"
                    style={{
                      transform: `translateX(${r2(drag.on ? (drag.dx / drag.width) * 90 : 0)}%)`,
                      transition: drag.on ? "none" : "transform .6s cubic-bezier(.22,1,.36,1)",
                    }}
                  />
                ) : null}
                <span className="dshade" style={{ opacity: r2(dim) }} />
                <div className="dtop" style={{ opacity: capOpacity }}>
                  <span className="dchip">
                    <i aria-hidden="true" />
                    {card.chip}
                  </span>
                  <span className="dcount">
                    <b>{pad(index + 1)}</b>
                    <span> / {pad(count)}</span>
                  </span>
                </div>
                <div className="dcap" style={{ opacity: capOpacity }}>
                  <p className="k">{copy.styleLabel}</p>
                  <p className="n">{card.name}</p>
                  <div className="dm">
                    <div className="dpills">
                      <span className="dpill">{card.familyLabel}</span>
                      {region ? (
                        <span className="dpill">
                          <PinIcon aria-hidden="true" />
                          {region}
                        </span>
                      ) : null}
                    </div>
                    {card.href ? (
                      <Link
                        className="dgo"
                        href={card.href}
                        tabIndex={isTop ? 0 : -1}
                        aria-label={fill(copy.explore, { name: card.name })}
                        onClick={(e) => {
                          if (Math.abs(gesture.current.moved) > 6) e.preventDefault();
                        }}
                      >
                        <ArrowRightIcon />
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {fill(copy.status, { name: top.name, n: topIndex + 1, total: count })}
        </p>
      </div>
      <div className="hl-dial">
        <div className="dctl">
          <button type="button" className="dbtn" aria-label={copy.prev} disabled={pos <= 0} onClick={back}>
            <ArrowLeftIcon />
          </button>
          <p className="dnum" aria-hidden="true">
            <b>{pad(topIndex + 1)}</b>
            <span> / {pad(count)}</span>
          </p>
          <div className="dticks" role="group" aria-label={copy.goTo} ref={ticksRef}>
            {cards.map((c, k) => (
              <button
                key={c.slug}
                type="button"
                className="dtick"
                aria-label={fill(copy.showStyle, { name: c.name })}
                aria-current={k === topIndex}
                onClick={() => goTo(k)}
              />
            ))}
          </div>
          <button type="button" className="dnext" onClick={() => advance(-1)}>
            {copy.next}
            <ArrowRightIcon />
          </button>
        </div>
      </div>
    </>
  );
}
