import { groupAreas, headline, type Craft } from "@/config/creator-studio";
import { features } from "@/config/flags";
import type { PublicCreator } from "@/lib/creators/public";
import { parseAmount, rupees, yearsSince } from "@/lib/studio-parse";

const CRAFT_BY_CATEGORY: Record<string, Craft> = {
  photography: "photography",
  "films-and-videography": "videography",
  "beauty-and-makeup": "makeup",
};

/**
 * The public creator page: what a customer reads. Server-drawn so search engines and slow phones get it at
 * once. Built from the public views only. The final visual design of this page is a separate step (the
 * Creator Studio design pass); this version is complete and correct, in the site's own look.
 */
export function PublicProfile({ c, now }: { c: PublicCreator; now: number }) {
  const d = c.details;
  const crafts = c.categories.map((x) => CRAFT_BY_CATEGORY[x.slug]).filter((x): x is Craft => !!x);
  const years = d.since ? yearsSince(d.since, now) : c.experienceYears;
  const amount = d.price?.text ? parseAmount(d.price.text) : null;
  const price = d.price?.quoteOnly ? "A quote for each job" : amount ? `From ${rupees(amount)} ${d.price?.unit ?? ""}`.trim() : null;
  const areas = groupAreas(d.areas ?? []);
  const gear = [...(d.gear?.cameras ?? []), ...(d.gear?.lenses ?? []), ...(d.gear?.lights ?? [])];
  const initials = c.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const covers = c.photos.slice(0, 3);
  const bases = (d.bases ?? []).join(" and ");

  return (
    <article className="cs-pub">
      <div className="cs-pub-cover" data-n={covers.length} aria-hidden="true">
        {covers.length > 0 ? (
          // eslint-disable-next-line @next/next/no-img-element
          covers.map((p) => <img key={p.id} src={p.src.medium ?? p.src.thumb} alt="" />)
        ) : (
          <><i /><i /><i /></>
        )}
      </div>

      <header className="cs-pub-head">
        <span className="cs-pub-av" aria-hidden="true">{initials}</span>
        <div>
          <h1>
            {c.name}
            {c.verified ? <span className="pv-ok">Verified</span> : null}
          </h1>
          <p>
            {headline(crafts)}
            {bases ? ` · ${bases}` : ""}
            {years ? ` · ${years} years` : ""}
          </p>
          {price ? <p className="cs-pub-price">{price}</p> : null}
        </div>
        <button type="button" className="pv-cta" disabled>
          {features.enquiries ? "Enquire" : "Enquiries open soon"}
        </button>
      </header>

      {c.about || d.about?.mr ? (
        <section>
          <h2>About</h2>
          {c.about ? <p>{c.about}</p> : null}
          {d.about?.mr && d.about.mr !== c.about ? <p lang="mr">{d.about.mr}</p> : null}
          {d.story ? <p className="pv-story">“{d.story}”</p> : null}
        </section>
      ) : null}

      {c.services.length > 0 ? (
        <section>
          <h2>What I do</h2>
          <div className="pv-chips">{c.services.map((s) => <span key={s.name}>{s.name}</span>)}</div>
          {(d.styles ?? []).length > 0 ? (
            <div className="pv-chips pv-styles">{d.styles!.map((s) => <span key={s} data-style="">{s}</span>)}</div>
          ) : null}
        </section>
      ) : null}

      {c.photos.length > 0 ? (
        <section>
          <h2>Portfolio</h2>
          <ul className="cs-pub-grid">
            {c.photos.map((p) => (
              <li key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.src.medium ?? p.src.thumb}
                  srcSet={[p.src.thumb && `${p.src.thumb} 480w`, p.src.medium && `${p.src.medium} 960w`, p.src.large && `${p.src.large} 1600w`].filter(Boolean).join(", ")}
                  sizes="(min-width: 900px) 33vw, 50vw"
                  alt={p.alt}
                  width={p.width ?? undefined}
                  height={p.height ?? undefined}
                  loading="lazy"
                  style={p.blur ? { backgroundImage: `url(${p.blur})`, backgroundSize: "cover" } : undefined}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {c.packages.length > 0 ? (
        <section>
          <h2>Packages</h2>
          <div className="pv-packs">
            {c.packages.map((p) => (
              <article key={p.id}>
                <b>{p.name}</b>
                <strong>{p.priceMinor ? rupees(p.priceMinor / 100) : "Price on request"}</strong>
                {p.description ? <small>{p.description}</small> : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {d.teaches ? (
        <section>
          <h2>Learn with me</h2>
          {d.teachNote ? <p>{d.teachNote}</p> : null}
          {(d.courses ?? []).filter((x) => x.name).length > 0 ? (
            <ul className="pv-list">
              {d.courses!.filter((x) => x.name).map((x) => (
                <li key={x.id}><b>{x.name}</b>{x.length ? ` · ${x.length}` : ""}{x.fee ? ` · ${x.fee}` : ""}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {gear.length > 0 ? (
        <section>
          <h2>Gear</h2>
          <div className="pv-chips pv-gear">{gear.map((g) => <span key={g}>{g}</span>)}</div>
        </section>
      ) : null}

      <section>
        <h2>Experience and areas</h2>
        <dl className="pv-facts">
          {c.tagline ? (<><dt>Speciality</dt><dd>{c.tagline}</dd></>) : null}
          {d.since ? (<><dt>Since</dt><dd>{d.since}</dd></>) : null}
          {d.team ? (<><dt>Team</dt><dd>{d.team} people</dd></>) : null}
          {areas.length ? (<><dt>Works in</dt><dd className="pv-areas">{areas.map((l) => <span key={l}>{l}</span>)}</dd></>) : null}
          {c.languages.length ? (<><dt>Speaks</dt><dd>{c.languages.map((l) => ({ mr: "Marathi", hi: "Hindi", en: "English", kok: "Konkani", gu: "Gujarati" })[l] ?? l).join(", ")}</dd></>) : null}
        </dl>
      </section>

      <section>
        <h2>Reviews</h2>
        <p className="pv-empty">Only real, checked reviews from customers will appear here.</p>
      </section>

      {d.instagram ? (
        <p className="cs-pub-social">
          <a href={`https://instagram.com/${d.instagram}`} target="_blank" rel="noopener noreferrer nofollow">Instagram @{d.instagram}</a>
        </p>
      ) : null}
    </article>
  );
}
