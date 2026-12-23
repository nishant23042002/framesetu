"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";

export type HowStep = { title: string; text: string };

const SECONDS = 7;
const pad = (n: number) => String(n).padStart(2, "0");

const subscribeCalm = (cb: () => void) => {
  const q = window.matchMedia("(prefers-reduced-motion: reduce)");
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
};
const readCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * How it works: one story told twice. The four steps are a list you can open (tap, point, or arrows), and
 * beside it a dark stage acts out the open step: browse and tap a creator, fill three shortlist slots and
 * compare, fill in a date, a time and a place and send the enquiry, and the creator getting in touch. It plays through on its own while it is on screen (a thin line under the step shows the time) and
 * stops for good the moment you choose a step yourself; the pause button stops or restarts it. With reduced
 * motion it does not play by itself. The stage is a picture of the idea, so it is hidden from screen readers;
 * the list says everything. Phones show the stage first, then the list.
 */
export function HowItWorks({
  steps,
  art,
  copy,
}: {
  steps: HowStep[];
  /** Picture backgrounds for the stage's tiles, cycled if there are fewer than nine. */
  art: string[];
  copy: {
    compare: string[];
    send: string;
    replied: string;
    pause: string;
    play: string;
    stepsLabel: string;
  };
}) {
  const [active, setActive] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [held, setHeld] = useState(false);
  const calm = useSyncExternalStore(subscribeCalm, readCalm, () => false);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(Boolean(e?.isIntersecting)), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const running = !stopped && !calm && onScreen && !held;
  const tile = (i: number) => art[i % Math.max(art.length, 1)] ?? "#1b2748";

  const choose = (i: number) => {
    setActive(i);
    setStopped(true);
    // On a phone the stage is above the list: bring it into view so the tap is answered where you can see it.
    const stage = root.current?.querySelector(".hw-stage");
    if (stage && window.matchMedia("(max-width: 899px)").matches) {
      const r = stage.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 90) {
        stage.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
      }
    }
  };
  const onKey = (e: React.KeyboardEvent) => {
    const n = steps.length;
    // Arrows move from the step that has focus, which is not always the open one.
    const buttons = Array.from(list.current?.querySelectorAll<HTMLElement>(".hw-btn") ?? []);
    const from = Math.max(buttons.indexOf(document.activeElement as HTMLElement), 0);
    let to = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") to = (from + 1) % n;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") to = (from - 1 + n) % n;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    if (to < 0) return;
    e.preventDefault();
    choose(to);
    list.current?.querySelectorAll<HTMLElement>(".hw-btn")[to]?.focus();
  };

  return (
    <div
      className="hw"
      ref={root}
      data-step={active}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <div className="hw-listcol">
        <ol className="hw-steps" ref={list} aria-label={copy.stepsLabel} onKeyDown={onKey}>
          {steps.map((s, i) => {
            const on = i === active;
            return (
              <li key={s.title} className={on ? "hw-s on" : "hw-s"}>
                <h3 className="hw-h">
                  <button
                    type="button"
                    className="hw-btn"
                    aria-expanded={on}
                    aria-controls={`hw-p${i}`}
                    onClick={() => choose(i)}
                  >
                    <span className="hw-n" aria-hidden="true">
                      {pad(i + 1)}
                    </span>
                    <span className="hw-t">{s.title}</span>
                  </button>
                </h3>
                <div className="hw-body" id={`hw-p${i}`}>
                  <div>
                    <p>{s.text}</p>
                  </div>
                </div>
                {on && !stopped && !calm ? (
                  <span className="hw-line" aria-hidden="true">
                    <i
                      key={active}
                      style={
                        {
                          animationDuration: `${SECONDS}s`,
                          animationPlayState: running ? "running" : "paused",
                        } as CSSProperties
                      }
                      onAnimationEnd={() => setActive((a) => (a + 1) % steps.length)}
                    />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
        {!calm ? (
          <button
            type="button"
            className="hw-pause"
            aria-pressed={stopped}
            aria-label={stopped ? copy.play : copy.pause}
            onClick={() => setStopped((v) => !v)}
          >
            {stopped ? (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M8 5v14M16 5v14" />
              </svg>
            )}
            <span>{stopped ? copy.play : copy.pause}</span>
          </button>
        ) : null}
      </div>

      <div className="hw-stage" aria-hidden="true">
        <span className="hw-count">
          {pad(active + 1)} / {pad(steps.length)}
        </span>

        {/* 1: browse, tap a creator */}
        <div className={active === 0 ? "hw-scene hw-sc1 on" : "hw-scene hw-sc1"}>
          <div className="hw-mosaic">
            {Array.from({ length: 9 }, (_, i) => (
              <span
                key={i}
                className={i === 4 ? "hw-tile hw-pick" : "hw-tile"}
                style={{ background: tile(i), "--d": `${i * 70}ms` } as CSSProperties}
              />
            ))}
            <span className="hw-tap" />
            <span className="hw-meet">
              <i style={{ background: tile(4) }} />
              <b />
              <b />
            </span>
          </div>
        </div>

        {/* 2: three slots, then compare */}
        <div className={active === 1 ? "hw-scene hw-sc2 on" : "hw-scene hw-sc2"}>
          <div className="hw-slots">
            {[0, 1, 2].map((i) => (
              <span key={i} className="hw-slot">
                <span
                  className="hw-card"
                  style={{ background: tile(i + 1), "--d": `${300 + i * 260}ms` } as CSSProperties}
                />
              </span>
            ))}
          </div>
          <ul className="hw-cmp">
            {copy.compare.map((label, i) => (
              <li key={label} style={{ "--d": `${1200 + i * 130}ms` } as CSSProperties}>
                <span>{label}</span>
                <em style={{ "--w": `${40 + ((i * 37) % 55)}%` } as CSSProperties} />
                <em style={{ "--w": `${55 + ((i * 53) % 40)}%` } as CSSProperties} />
                <em style={{ "--w": `${30 + ((i * 29) % 60)}%` } as CSSProperties} />
              </li>
            ))}
          </ul>
        </div>

        {/* 3: choose a day, a time and a place, then send */}
        <div className={active === 2 ? "hw-scene hw-sc3 on" : "hw-scene hw-sc3"}>
          <div className="hw-bkcard">
            <ul className="hw-days">
              {[14, 15, 16, 17, 18, 19, 20].map((d) => (
                <li key={d} className={d === 17 ? "sel" : undefined}>
                  {d}
                </li>
              ))}
            </ul>
            <div className="hw-times">
              <span />
              <span className="sel" />
              <span />
            </div>
            <div className="hw-where">
              <svg viewBox="0 0 24 24" focusable="false">
                <path d="M12 21s-6.5-5.4-6.5-10.2A6.5 6.5 0 0 1 18.5 10.8C18.5 15.6 12 21 12 21z" />
                <circle cx="12" cy="10.5" r="2.3" />
              </svg>
              <b />
            </div>
          </div>
          <span className="hw-confirm">
            {copy.send}
            <ArrowRightIcon aria-hidden="true" />
          </span>
        </div>

        {/* 4: the creator gets in touch */}
        <div className={active === 3 ? "hw-scene hw-sc4 on" : "hw-scene hw-sc4"}>
          <span className="hw-ok">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M5 4h3.5l1.6 4.1-2 1.3a11 11 0 0 0 5.5 5.5l1.3-2L19 14.5V18a2 2 0 0 1-2 2A13 13 0 0 1 3 6a2 2 0 0 1 2-2z" />
            </svg>
          </span>
          <div className="hw-slip">
            <div className="hw-by">
              <i style={{ background: tile(5) }} />
              <span>
                <b />
                <b className="short" />
              </span>
              <em>{copy.replied}</em>
            </div>
            <ul className="hw-meta">
              <li>
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M5 4h3.5l1.6 4.1-2 1.3a11 11 0 0 0 5.5 5.5l1.3-2L19 14.5V18a2 2 0 0 1-2 2A13 13 0 0 1 3 6a2 2 0 0 1 2-2z" />
                </svg>
                <b style={{ width: "46%" }} />
              </li>
              <li>
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V16A2.5 2.5 0 0 1 4 13.5z" />
                </svg>
                <b style={{ width: "60%" }} />
              </li>
              <li>
                <svg viewBox="0 0 24 24" focusable="false">
                  <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
                  <path d="M8 3.5v4M16 3.5v4M4 10h16" />
                </svg>
                <b style={{ width: "34%" }} />
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
