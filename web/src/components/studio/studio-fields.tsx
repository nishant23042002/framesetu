"use client";

import { useId, useState, type ReactNode } from "react";
import { ALL_PLACES, PLACES } from "@/config/creator-studio";
import { splitTags } from "@/lib/studio-parse";

export function Ico({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="cs-f">
      <span>{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="cs-sw" onClick={() => onChange(!on)}>
      <i aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function Chips({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="cs-chips">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}>
            {on ? <Ico d="M5 12.5l4.5 4.5L19 7.5" size={14} /> : null}
            {o}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Type and press Enter (or a comma) to add. Pasting a whole list, even one written with slashes, adds every item.
 * Suggestions come from a datalist, so a creator can pick or type their own.
 */
export function TagInput({ value, onChange, label, placeholder, suggestions, max }: {
  value: string[];
  onChange: (v: string[]) => void;
  label: string;
  placeholder?: string;
  suggestions?: string[];
  max?: number;
}) {
  const [text, setText] = useState("");
  const list = useId();
  const full = max !== undefined && value.length >= max;
  const add = (raw: string) => {
    const items = splitTags(raw).filter((t) => !value.some((v) => v.toLowerCase() === t.toLowerCase()));
    if (items.length === 0) return setText("");
    onChange([...value, ...items].slice(0, max ?? 99));
    setText("");
  };
  return (
    <div className="cs-tags">
      {value.length > 0 ? (
        <ul>
          {value.map((t) => (
            <li key={t}>
              <span>{t}</span>
              <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}>×</button>
            </li>
          ))}
        </ul>
      ) : null}
      {!full ? (
        <>
          <input
            aria-label={label}
            list={suggestions ? list : undefined}
            value={text}
            placeholder={placeholder}
            onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value) : setText(e.target.value))}
            onPaste={(e) => {
              const t = e.clipboardData.getData("text");
              if (/[,;\n/]/.test(t)) {
                e.preventDefault();
                add(t);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(text);
              }
            }}
            onBlur={() => text.trim() && add(text)}
          />
          {suggestions ? <datalist id={list}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist> : null}
        </>
      ) : (
        <small className="cs-note">That is the most you can add here.</small>
      )}
    </div>
  );
}

/**
 * Where the creator works. A district or city can be taken whole ("All of Raigad") or by town. Search finds any
 * place, and a place we do not list can be typed in. Stored as "D:name" or "T:name".
 */
export function AreaPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [active, setActive] = useState("Raigad");
  const [q, setQ] = useState("");
  const has = (t: string) => value.includes(t);
  const toggle = (t: string) => onChange(has(t) ? value.filter((x) => x !== t) : [...value, t]);
  const token = (place: string) => (place in PLACES ? `D:${place}` : `T:${place}`);
  const label = (place: string) => (PLACES[place]?.length ? `All of ${place}` : place);
  const query = q.trim().toLowerCase();
  const found = query ? ALL_PLACES.filter((x) => x.toLowerCase().includes(query)).slice(0, 14) : [];
  const exact = found.some((x) => x.toLowerCase() === query);
  const countIn = (d: string) =>
    value.filter((t) => t === `D:${d}` || PLACES[d]?.some((tw) => t === `T:${tw}`)).length;
  const pretty = (t: string) => (t.startsWith("D:") ? label(t.slice(2)) : t.slice(2));
  return (
    <div className="cs-areas">
      <input aria-label="Search a place" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a town or city, like Pune" />
      {query ? (
        <div className="cs-chips">
          {found.map((x) => (
            <button key={x} type="button" aria-pressed={has(token(x))} onClick={() => toggle(token(x))}>
              {x in PLACES ? label(x) : x}
            </button>
          ))}
          {!exact ? (
            <button type="button" onClick={() => { toggle(`T:${q.trim()}`); setQ(""); }}>
              Add “{q.trim()}”
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="cs-dtabs" role="tablist" aria-label="Districts">
            {Object.keys(PLACES).map((d) => (
              <button key={d} type="button" role="tab" aria-selected={active === d} onClick={() => setActive(d)}>
                {d}
                {countIn(d) > 0 ? <em>{countIn(d)}</em> : null}
              </button>
            ))}
          </div>
          <div className="cs-chips">
            <button type="button" aria-pressed={has(`D:${active}`)} onClick={() => toggle(`D:${active}`)}>
              {label(active)}
            </button>
            {PLACES[active]!.map((tw) => (
              <button key={tw} type="button" aria-pressed={has(`T:${tw}`) || has(`D:${active}`)} disabled={has(`D:${active}`)} onClick={() => toggle(`T:${tw}`)}>
                {tw}
              </button>
            ))}
          </div>
        </>
      )}
      {value.length > 0 ? (
        <div className="cs-picked">
          <b>You work in</b>
          <ul>
            {value.map((t) => (
              <li key={t}>
                {pretty(t)}
                <button type="button" aria-label={`Remove ${pretty(t)}`} onClick={() => toggle(t)}>×</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
