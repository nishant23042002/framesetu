"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CheckCircleIcon, CheckIcon, VerifiedIcon } from "@/components/ui/icons";

export type TrustLevel = { tag: string; title: string; items: string[] };

/**
 * Trust, as the anatomy of a profile. A sample profile card sits in the middle; the checks behind each level
 * stand on either side of it, joined to it by thin lines. The switch above chooses a level: the card's badge
 * changes (a plain tick for Listed, the green seal for Verified, a dashed gold star for the later Top rated)
 * and the checks of that level light up, so a visitor sees exactly what a badge stands for. All the words are
 * real text in a list for every level, lit or not, so nothing is hidden from screen readers; the picture of
 * the card itself is decorative. On a phone the page stays short: a slim profile row, then only the checks of the
 * chosen level as small pills (with a note that each level includes the ones before it).
 */
export function TrustLadder({
  levels,
  art,
  switchLabel,
  laterLabel,
  plusLabel,
}: {
  levels: [TrustLevel, TrustLevel, TrustLevel];
  art: string;
  switchLabel: string;
  laterLabel: string;
  plusLabel: string;
}) {
  const [level, setLevel] = useState(1);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const [listed, verified, later] = levels;
  // Listed is always lit; Verified from level 2 up; the later level only when it is chosen.
  const lit = [true, level >= 1, level === 2];

  const group = (l: TrustLevel, i: number, className: string) => (
    <section
      className={["ta-grp", className, lit[i] ? "lit" : ""].filter(Boolean).join(" ")}
      data-g={i}
      aria-labelledby={`ta-h${i}`}
    >
      <h3 id={`ta-h${i}`} className="ta-gh">
        <span>{l.tag}</span>
        {l.title}
      </h3>
      <ul>
        {l.items.map((text, k) => (
          <li key={text} style={{ "--k": k } as CSSProperties}>
            <span className="ta-tick" aria-hidden="true">
              <CheckIcon />
            </span>
            {text}
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div
      className={seen ? "ta seen" : "ta"}
      data-level={level}
      ref={root}
      style={{ "--on": level } as CSSProperties}
    >
      <div className="ta-switch" role="group" aria-label={switchLabel}>
        <span className="ta-thumb" aria-hidden="true" />
        {levels.map((l, i) => (
          <button key={l.title} type="button" aria-pressed={level === i} onClick={() => setLevel(i)}>
            {l.title}
            {i === 2 ? <small>{laterLabel}</small> : null}
          </button>
        ))}
      </div>

      <div className="ta-stage">
        <p className="ta-plus">{plusLabel}</p>
        {group(listed, 0, "ta-l")}

        <figure className="ta-card" aria-hidden="true">
          <div className="ta-pic">
            <span className="ta-pic-art" style={{ background: art }} />
            <span className="ta-chip" key={`c${level}`}>
              {levels[level]?.title}
            </span>
            <span className="ta-seal" key={`s${level}`} data-l={level}>
              {level === 0 ? (
                <CheckCircleIcon />
              ) : level === 1 ? (
                <VerifiedIcon />
              ) : (
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.8 6.7 19.6l1.1-5.8L3.5 9.7l5.9-.8z" />
                </svg>
              )}
            </span>
          </div>
          <div className="ta-body">
            <b />
            <b className="short" />
            <div className="ta-pills">
              <i />
              <i />
              <i />
            </div>
          </div>
        </figure>

        {group(verified, 1, "ta-r")}
        {group(later, 2, "ta-later")}
      </div>
    </div>
  );
}
