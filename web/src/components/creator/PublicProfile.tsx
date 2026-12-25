import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { PackageView } from "@/components/creator/PackageView";
import { Gallery } from "@/components/creator/public/Gallery";
import { PageTools, SectionTabs } from "@/components/creator/public/PageTools";
import { Videos } from "@/components/creator/public/Videos";
import { Crumbs } from "@/components/layout/Crumbs";
import { ReportButton, type ReportLabels } from "@/components/creator/ReportButton";
import { CreatorCards } from "@/components/home/CreatorCards";
import { CheckCircleIcon, VerifiedIcon } from "@/components/ui/icons";
import { headline, PLACES, TOWN_DISTRICT, type Craft } from "@/config/creator-studio";
import { features } from "@/config/flags";
import type { CreatorCard } from "@/lib/catalog/types";
import { PAGE_SECTIONS, type PageSection } from "@/lib/creators/page-layout";
import { priceLine } from "@/lib/creators/price-line";
import type { PublicCreator } from "@/lib/creators/public";
import { pageLinks } from "@/lib/creators/social-links";
import { formatMoney } from "@/lib/money/format";
import { yearsSince } from "@/lib/studio-parse";
import "@/styles/creator-page.css";

const CRAFT_BY_CATEGORY: Record<string, Craft> = {
  photography: "photography",
  "films-and-videography": "videography",
  "beauty-and-makeup": "makeup",
  "salon-and-beauty": "salon",
};

const LANGUAGE: Record<string, string> = { mr: "Marathi", hi: "Hindi", en: "English", kok: "Konkani", gu: "Gujarati" };

const TAB: Record<PageSection, string> = {
  about: "About",
  services: "Services",
  portfolio: "Portfolio",
  packages: "Packages",
  courses: "Courses",
  gear: "Gear",
  experience: "Experience",
  links: "Links",
};

export type ProfileLinks = {
  /** The address of a place's page, by the name the creator used, when that page exists. */
  place: Record<string, string>;
  /** The address of the list filtered to a style, by the style's name. */
  style: Record<string, string>;
  /** This page's own address. */
  self: string;
  category: { href: string; name: string } | null;
};

/**
 * The public creator page: what a customer reads. Server-drawn so search engines and slow phones get it at once,
 * built from the public views only, in the order the creator chose.
 */
export function PublicProfile({
  c,
  now,
  report,
  similar,
  links: to,
  creatorBase,
}: {
  c: PublicCreator;
  now: number;
  report: ReportLabels;
  similar: CreatorCard[];
  links: ProfileLinks;
  /** Where creator pages live ("/creators", with the language part when there is one). */
  creatorBase: string;
}) {
  const d = c.details;
  const crafts = c.categories.map((x) => CRAFT_BY_CATEGORY[x.slug]).filter((x): x is Craft => !!x);
  const years = d.since ? yearsSince(d.since, now) : c.experienceYears;
  const price = priceLine(d.price);
  const fromService = c.services.map((s) => s.fromPriceMinor).filter((n): n is number => n !== null);
  const fromLine = price ?? (fromService.length ? `From ${formatMoney(Math.min(...fromService))}` : "Price on request");
  // Whole districts first, then the single towns outside them, each with the name its own page goes by.
  const tokens = d.areas ?? [];
  const districts = tokens.filter((x) => x.startsWith("D:")).map((x) => x.slice(2));
  const areas = [
    ...districts.map((name) => ({ name, label: PLACES[name]?.length ? `All of ${name}` : name })),
    ...tokens
      .filter((x) => x.startsWith("T:"))
      .map((x) => x.slice(2))
      .filter((name) => !districts.includes(TOWN_DISTRICT[name] ?? ""))
      .map((name) => ({ name, label: name })),
  ];
  const gear = [
    ["Cameras", d.gear?.cameras ?? []],
    ["Lenses", d.gear?.lenses ?? []],
    ["Lights and other", d.gear?.lights ?? []],
  ].filter(([, list]) => list!.length > 0) as [string, string[]][];
  const initials = c.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const cover = c.photos.find((p) => p.id === c.coverId) ?? c.photos[0];
  const bases = (d.bases ?? []).join(" and ");
  const social = pageLinks(d);
  const courses = (d.courses ?? []).filter((x) => x.name);
  const enquire = features.enquiries ? "Enquire" : "Enquiries open soon";

  const sections: Record<PageSection, ReactNode> = {
    portfolio: c.photos.length || c.videos.length ? (
      <>
        <h2>Portfolio</h2>
        {c.photos.length ? (
          <Gallery
            name={c.name}
            report={report}
            photos={c.photos.map((p) => ({
              id: p.id,
              alt: p.alt,
              small: p.src.medium ?? p.src.thumb ?? null,
              large: p.src.large ?? p.src.medium ?? p.src.thumb ?? null,
              srcSet: [p.src.thumb && `${p.src.thumb} 480w`, p.src.medium && `${p.src.medium} 960w`].filter(Boolean).join(", "),
              blur: p.blur,
            }))}
          />
        ) : null}
        {c.videos.length ? (
          <>
            <h3>Films and reels</h3>
            <Videos videos={c.videos} />
          </>
        ) : null}
      </>
    ) : null,
    packages: c.packages.length ? (
      <>
        <h2>Packages</h2>
        <div className="pg-packs">
          {c.packages.map((p) => (
            <PackageView key={p.id} pack={p} />
          ))}
        </div>
        <p className="pg-fine">Prices are set by the creator. The final price is agreed between you and them.</p>
      </>
    ) : null,
    about: c.about || d.about?.mr ? (
      <>
        <h2>About</h2>
        {c.about ? <p className="pg-lead">{c.about}</p> : null}
        {d.about?.mr && d.about.mr !== c.about ? <p lang="mr">{d.about.mr}</p> : null}
        {d.story ? <blockquote>{d.story}</blockquote> : null}
      </>
    ) : null,
    services: c.services.length ? (
      <>
        <h2>What I do</h2>
        <ul className="pg-services">
          {c.services.map((s) => (
            <li key={s.name}>
              <span>{s.name}</span>
              {s.fromPriceMinor !== null ? <b>from {formatMoney(s.fromPriceMinor)}</b> : <b>on request</b>}
            </li>
          ))}
        </ul>
        {(d.styles ?? []).length ? (
          <>
            <h3>Style</h3>
            <ul className="pg-chips">
              {d.styles!.map((s) => (
                <li key={s}>{to.style[s] ? <Link href={to.style[s]!}>{s}</Link> : <span>{s}</span>}</li>
              ))}
            </ul>
          </>
        ) : null}
      </>
    ) : null,
    experience: c.tagline || d.since || d.team || areas.length || c.languages.length ? (
      <>
        <h2>Experience and areas</h2>
        <dl className="pg-facts">
          {c.tagline ? (<div><dt>Speciality</dt><dd>{c.tagline}</dd></div>) : null}
          {d.since ? (<div><dt>Working since</dt><dd>{d.since}</dd></div>) : null}
          {d.team ? (<div><dt>Team</dt><dd>{d.team === "1" ? "Just me" : `${d.team} people`}</dd></div>) : null}
          {bases ? (<div><dt>Based in</dt><dd>{bases}</dd></div>) : null}
          {c.languages.length ? (<div><dt>Speaks</dt><dd>{c.languages.map((l) => LANGUAGE[l] ?? l).join(", ")}</dd></div>) : null}
        </dl>
        {areas.length ? (
          <>
            <h3>Works in</h3>
            <ul className="pg-chips">
              {areas.map((a) => (
                <li key={a.name}>{to.place[a.name] ? <Link href={to.place[a.name]!}>{a.label}</Link> : <span>{a.label}</span>}</li>
              ))}
            </ul>
          </>
        ) : null}
      </>
    ) : null,
    gear: gear.length ? (
      <>
        <h2>Gear</h2>
        <div className="pg-gear">
          {gear.map(([title, list]) => (
            <div key={title}>
              <h3>{title}</h3>
              <ul>
                {list.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </>
    ) : null,
    courses: d.teaches ? (
      <>
        <h2>Learn with me</h2>
        {d.teachNote ? <p>{d.teachNote}</p> : null}
        {courses.length ? (
          <ul className="pg-courses">
            {courses.map((x) => (
              <li key={x.id}>
                <b>{x.name}</b>
                <span>{[x.length, x.fee].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </>
    ) : null,
    links: social.length ? (
      <>
        <h2>Find me elsewhere</h2>
        <ul className="pg-chips">
          {social.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noopener noreferrer nofollow">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </>
    ) : null,
  };

  const shown = c.layout.order.filter((s) => PAGE_SECTIONS.includes(s) && !c.layout.hidden.includes(s) && sections[s]);

  return (
    <article className="cs-pub pg">
      {to.category ? (
        <Crumbs
          items={[{ label: "Home", href: "/" }, { label: to.category.name, href: to.category.href }, { label: c.name }]}
        />
      ) : null}

      <div className="cs-pub-cover pg-cover">
        {cover && (cover.src.large ?? cover.src.medium) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover.src.large ?? cover.src.medium} alt="" fetchPriority="high" />
        ) : null}
      </div>

      <header className="pg-head">
        {c.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="pg-av" src={c.logo} alt={`${c.name} logo`} width={112} height={112} />
        ) : (
          <span className="pg-av" aria-hidden="true">
            {initials}
          </span>
        )}
        <div className="pg-id">
          <h1>{c.name}</h1>
          <p>
            {headline(crafts)}
            {bases ? ` in ${bases}` : ""}
          </p>
          <ul>
            <li data-ok={c.verified ? "" : undefined}>
              {c.verified ? <VerifiedIcon aria-hidden="true" /> : <CheckCircleIcon aria-hidden="true" />}
              {c.verified ? "Verified" : "Listed"}
            </li>
            {years ? <li>{years === 1 ? "1 year" : `${years} years`} of experience</li> : null}
            {d.team && d.team !== "1" ? <li>Team of {d.team}</li> : null}
          </ul>
        </div>
        <PageTools creator={{ id: c.id, name: c.name, art: cover?.src.thumb ? `url("${cover.src.thumb}") center / cover` : "var(--golden-hour)" }} path={to.self} />
      </header>

      {c.isDemo ? <p className="pg-sample">Sample page: a made-up business with placeholder pictures and videos, to show how a creator page works.</p> : null}

      <SectionTabs tabs={shown.map((s) => ({ id: `pg-${s}`, label: TAB[s] }))} />

      <div className="pg-cols">
        <div className="pg-main">
          {shown.map((s) => (
            <Fragment key={s}>
              <section id={`pg-${s}`}>{sections[s]}</section>
            </Fragment>
          ))}
          <section id="pg-reviews">
            <h2>Reviews</h2>
            <p className="pg-empty">Only real, checked reviews from customers will appear here.</p>
          </section>
        </div>

        <aside className="pg-aside" aria-label="Price and enquiry">
          <div className="pg-book">
            <p className="pg-from">{fromLine}</p>
            <button type="button" className="pg-cta" disabled>
              {enquire}
            </button>
            <h2 className="pg-how">How an enquiry works</h2>
            <ol>
              <li>Tell them your date and what you need.</li>
              <li>They reply and confirm if they are free.</li>
              <li>You agree the price and details together.</li>
            </ol>
          </div>
        </aside>
      </div>

      <div className="pg-dockbar">
        <p>{fromLine}</p>
        <button type="button" className="pg-cta" disabled>
          {enquire}
        </button>
      </div>

      {similar.length ? (
        <section className="pg-similar" aria-labelledby="pg-similar-h">
          <h2 id="pg-similar-h">More creators like this</h2>
          <CreatorCards creators={similar} hrefFor={(x) => `${creatorBase}/${x.areaSlug ?? "raigad"}/${x.slug}`} layout="list" labelledBy="pg-similar-h" />
        </section>
      ) : null}

      <p className="pg-report">
        <ReportButton targetType="creator" targetId={c.id} labels={report} />
      </p>
    </article>
  );
}
