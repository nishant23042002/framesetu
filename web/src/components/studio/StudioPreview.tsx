"use client";

import { useState, type CSSProperties } from "react";
import { TONES, groupAreas, headline, type Album, type Pack, type Profile } from "@/config/creator-studio";
import { parseAmount, rupees, yearsSince } from "@/lib/studio-parse";

export type PreviewData = {
  p: Profile;
  services: string[];
  styles: string[];
  albums: Album[];
  videos: string[];
  packs: Pack[];
  available: boolean;
  verified: boolean;
  live: boolean;
  photoSet: boolean;
  coverSet: boolean;
  year: number;
};

/**
 * The public profile, drawn from what the creator has typed, in the order the guide suggests: cover and name,
 * about, services, portfolio with filters, packages, training, gear, experience and areas, reviews, enquiry
 * button. It is the same picture the live site will show. Phone numbers are never shown here: they reach the
 * customer after the creator replies.
 */
export function StudioPreview({ d, phone }: { d: PreviewData; phone: boolean }) {
  const { p } = d;
  const [filter, setFilter] = useState("All");
  const [lang, setLang] = useState<"en" | "mr">("en");
  const both = !!p.about.en.trim() && !!p.about.mr.trim();
  const shownLang = both ? lang : p.about.en.trim() ? "en" : "mr";
  const about = p.about[shownLang];

  const cats = ["All", ...Array.from(new Set(d.albums.map((a) => a.category)))];
  const shown = [...d.albums]
    .filter((a) => a.consent && a.photos > 0)
    .filter((a) => filter === "All" || a.category === filter)
    .sort((a, b) => Number(b.featured) - Number(a.featured));
  const packs = d.packs.filter((k) => k.enabled);
  const amount = parseAmount(p.price);
  const from = p.quoteOnly ? "Quote for each job" : amount ? `From ${rupees(amount)} ${p.unit}` : "";
  const years = yearsSince(p.since, d.year);
  const gear = [...p.gear.cameras, ...p.gear.lenses, ...p.gear.lights];
  const areas = groupAreas(p.areas);
  const initials = (p.business || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const place = p.bases.join(" and ");

  return (
    <div className="pv" data-phone={phone ? "" : undefined}>
      <div className="pv-cover" aria-hidden="true" data-empty={d.coverSet ? undefined : ""}>
        <i />
        <i />
        <i />
      </div>
      <div className="pv-head">
        <span className="pv-av" aria-hidden="true" data-empty={d.photoSet ? undefined : ""}>
          {d.photoSet ? initials : "+"}
        </span>
        <div className="pv-id">
          <h3>
            {p.business || "Your business name"}
            {d.verified ? <span className="pv-ok">Verified</span> : null}
          </h3>
          <p>
            {headline(p.crafts)}
            {place ? ` · ${place}` : ""}
            {p.since && years !== null ? ` · ${years > 0 ? `${years} yrs` : "New"}` : ""}
          </p>
          <p className="pv-state" data-on={d.available ? "" : undefined}>
            <i aria-hidden="true" />
            {d.available ? "Taking new enquiries" : "Not taking enquiries right now"}
          </p>
        </div>
        <button type="button" className="pv-cta" tabIndex={-1}>
          Enquire
        </button>
      </div>
      {from ? <p className="pv-from">{from}</p> : null}

      {about ? (
        <section>
          <h4>About</h4>
          {both ? (
            <div className="pv-chips pv-filters">
              <button type="button" data-on={lang === "en" ? "" : undefined} onClick={() => setLang("en")}>English</button>
              <button type="button" data-on={lang === "mr" ? "" : undefined} onClick={() => setLang("mr")}>मराठी</button>
            </div>
          ) : null}
          <p lang={shownLang}>{about}</p>
          {p.story ? <p className="pv-story">“{p.story}”</p> : null}
        </section>
      ) : null}

      {d.services.length > 0 || d.styles.length > 0 ? (
        <section>
          <h4>What I do</h4>
          <div className="pv-chips">
            {d.services.map((s) => <span key={s}>{s}</span>)}
          </div>
          {d.styles.length > 0 ? (
            <div className="pv-chips pv-styles">
              {d.styles.map((s) => <span key={s} data-style="">{s}</span>)}
            </div>
          ) : null}
        </section>
      ) : null}

      <section>
        <h4>Portfolio</h4>
        {d.albums.length === 0 ? (
          <p className="pv-empty">Your albums appear here.</p>
        ) : (
          <>
            <div className="pv-chips pv-filters">
              {cats.map((c) => (
                <button key={c} type="button" data-on={filter === c ? "" : undefined} onClick={() => setFilter(c)}>{c}</button>
              ))}
            </div>
            <div className="pv-grid">
              {shown.map((a) => {
                const t = TONES[a.tone % TONES.length]!;
                return (
                  <figure key={a.id} style={{ "--a": t[0], "--b": t[1] } as CSSProperties}>
                    <figcaption>
                      <b>{a.name}</b>
                      <small>{a.category}{a.place ? ` · ${a.place}` : ""}</small>
                    </figcaption>
                    {a.featured ? <em>Featured</em> : null}
                  </figure>
                );
              })}
            </div>
            {d.albums.some((a) => !a.consent) ? (
              <p className="pv-hide">Albums without a permission tick are hidden from customers until you confirm.</p>
            ) : null}
          </>
        )}
        {d.videos.filter(Boolean).length > 0 ? (
          <p className="pv-vid">{d.videos.filter(Boolean).length} video link{d.videos.filter(Boolean).length > 1 ? "s" : ""} shown here</p>
        ) : null}
      </section>

      {packs.length > 0 ? (
        <section>
          <h4>Packages</h4>
          <div className="pv-packs">
            {packs.map((k) => (
              <article key={k.id}>
                <b>{k.name || "Package"}</b>
                <strong>{k.quote ? "Contact for quote" : parseAmount(k.price) ? rupees(parseAmount(k.price)) : "Price on request"}</strong>
                <ul>
                  {Object.entries(k.values)
                    .filter(([, v]) => v !== "" && v !== false)
                    .slice(0, 4)
                    .map(([key, v]) => <li key={key}>{typeof v === "boolean" ? key : String(v)}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {p.teaches ? (
        <section>
          <h4>Learn with me</h4>
          {p.teachNote ? <p>{p.teachNote}</p> : null}
          {p.courses.filter((c) => c.name).length > 0 ? (
            <ul className="pv-list">
              {p.courses.filter((c) => c.name).map((c) => (
                <li key={c.id}><b>{c.name}</b>{c.length ? ` · ${c.length}` : ""}{c.fee ? ` · ${c.fee}` : ""}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {gear.length > 0 ? (
        <section>
          <h4>Gear</h4>
          <div className="pv-chips pv-gear">{gear.map((g) => <span key={g}>{g}</span>)}</div>
        </section>
      ) : null}

      <section>
        <h4>Experience and areas</h4>
        <dl className="pv-facts">
          {p.speciality ? (<><dt>Speciality</dt><dd>{p.speciality}</dd></>) : null}
          {p.since && years !== null ? (<><dt>Since</dt><dd>{p.since}</dd></>) : null}
          {p.team ? (<><dt>Team</dt><dd>{p.team} people</dd></>) : null}
          {areas.length ? (<><dt>Works in</dt><dd className="pv-areas">{areas.map((l) => <span key={l}>{l}</span>)}</dd></>) : null}
          {p.languages.length ? (<><dt>Speaks</dt><dd>{p.languages.join(", ")}</dd></>) : null}
        </dl>
      </section>

      <section>
        <h4>Reviews</h4>
        <p className="pv-empty">Only real, checked reviews from customers appear here.</p>
      </section>

      <div className="pv-bar">
        <button type="button" tabIndex={-1}>Send enquiry</button>
        {p.instagram ? <span>@{p.instagram}</span> : null}
      </div>
      {!d.live ? <p className="pv-draft">Draft: customers cannot see this yet.</p> : null}
    </div>
  );
}
