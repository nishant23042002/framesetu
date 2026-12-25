"use client";

import { useEffect, useRef } from "react";
import type { PageSection } from "@/lib/creators/page-layout";
import type { Preview } from "./parts";
import { useSlide } from "./useSlide";

/** The headings the public page uses, so the preview says what customers will read. */
const HEADINGS: Partial<Record<PageSection, string>> = {
  about: "About",
  services: "What I do",
  portfolio: "Portfolio",
  packages: "Packages",
  courses: "Learn with me",
  gear: "Gear",
  experience: "Experience and areas",
};

function Part({ part, d }: { part: PageSection; d: Preview }) {
  if (part === "about")
    return (
      <>
        {d.about ? <p>{d.about}</p> : null}
        {d.aboutMr ? <p lang="mr">{d.aboutMr}</p> : null}
      </>
    );
  if (part === "portfolio")
    return (
      <div className="mp-pics">
        {d.photos.slice(0, 6).map((src) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt="" loading="lazy" />
        ))}
      </div>
    );
  if (part === "packages")
    return (
      <dl>
        {d.packages.map((p) => (
          <div key={p.id}>
            <dt>{p.name}</dt>
            <dd>{p.price}</dd>
          </div>
        ))}
      </dl>
    );
  if (part === "experience")
    return (
      <dl>
        {d.facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>
    );
  if (part === "courses")
    return (
      <>
        {d.teachNote ? <p>{d.teachNote}</p> : null}
        {d.courses.map((c) => (
          <p key={c}>{c}</p>
        ))}
      </>
    );
  const chips = part === "services" ? [...d.services, ...d.styles] : part === "gear" ? d.gear : d.links;
  return (
    <ul className="mp-chips">
      {chips.map((c, i) => (
        // A style and a service can share a word ("Candid"), so the place in the list is part of the key.
        <li key={`${i}-${c}`}>{c}</li>
      ))}
    </ul>
  );
}

/**
 * A small version of the public page, drawn from what is saved: hide or move a part in the list and it changes
 * here at once. `focus` is the part being pointed at in the list, which the preview brings into view.
 */
export function PagePreview({ data: d, parts, focus }: { data: Preview; parts: PageSection[]; focus: PageSection | null }) {
  const screen = useRef<HTMLDivElement>(null);
  const blocks = useRef<HTMLDivElement>(null);
  useSlide(blocks, parts.join());

  useEffect(() => {
    if (!focus) return;
    const box = screen.current;
    const el = blocks.current?.querySelector<HTMLElement>(`[data-flip="${focus}"]`);
    if (box && el && box.scrollHeight > box.clientHeight) box.scrollTo({ top: el.offsetTop - 40, behavior: "smooth" });
  }, [focus]);

  const initials = d.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="mp-phone">
      <div className="mp-screen" ref={screen} tabIndex={0} aria-label="Preview of your page">
        {d.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="mp-cover" src={d.coverUrl} alt="" />
        ) : (
          <span className="mp-cover mp-cover-blank">Your cover photo</span>
        )}
        <div className="mp-id">
          <span className="mp-av" aria-hidden="true">
            {d.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.logoUrl} alt="" />
            ) : (
              initials
            )}
          </span>
          <b>{d.name}</b>
          {d.line ? <small>{d.line}</small> : null}
          {d.price ? <strong>{d.price}</strong> : null}
          <span className="mp-enquire">{d.enquire}</span>
        </div>
        <div className="mp-blocks" ref={blocks}>
          {parts.map((part) => (
            <div key={part} className="mp-block" data-flip={part} data-focus={focus === part ? "" : undefined}>
              {HEADINGS[part] ? <h3>{HEADINGS[part]}</h3> : null}
              <Part part={part} d={d} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
