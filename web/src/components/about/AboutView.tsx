import Link from "next/link";
import { ArrowRightIcon, ExternalIcon } from "@/components/ui/icons";
import { SCRIM_NARROW, SCRIM_WIDE, scrimCss } from "@/lib/about/scrim";
import {
  initials,
  splitEmphasis,
  type ResolvedAbout,
  type ResolvedFounder,
  type ResolvedSlot,
} from "@content/about";

/**
 * Words that belong to the page's furniture, not to the client's copy (labels and short notes). The
 * client's copy itself comes from content/about and is never written in a component (a test checks).
 */
export type AboutLabels = {
  placeholderPhoto: string;
  unconfirmed: string;
  readStory: string;
  /** "Portrait of {name}" */
  portraitOf: string;
  /** "Placeholder for {what}" */
  placeholderFor: string;
  /** "N° {n}" */
  founderNumber: string;
  foundersList: string;
  /** "Links for {name}" */
  socialLinks: string;
  slotBackground: string;
  slotCandid: string;
  slotGroup: string;
  /** "the portrait of {name}" */
  slotPortrait: string;
  specBackground: string;
  specCandid: string;
  specGroup: string;
  specPortrait: string;
};

export type AboutMode = {
  /** In production nothing says "placeholder" and picture frames without a photograph are left out. */
  isProduction: boolean;
  /** Address of a founder's story page, drawn only for a founder who has one (M-later). */
  storyHref?: (slug: string) => string;
};

const LINK_LABELS = { linkedin: "LinkedIn", instagram: "Instagram", website: "Website" } as const;

/** Renders a headline with its asterisk-marked word in italics. */
export function Emph({ text }: { text: string }) {
  return (
    <>
      {splitEmphasis(text).map((part, i) =>
        part.em ? <em key={i}>{part.text}</em> : <span key={i}>{part.text}</span>,
      )}
    </>
  );
}

const fill = (template: string, vars: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");

/** A real photograph, when one exists: responsive sources if the image build made them, else the file. */
function RealPhoto({ slot, eager = false }: { slot: ResolvedSlot; eager?: boolean }) {
  const object = slot.focal ? `${slot.focal.x * 100}% ${slot.focal.y * 100}%` : "50% 50%";
  const byType = (type: string) =>
    (slot.variants ?? [])
      .filter((v) => v.type === type)
      .sort((a, b) => a.width - b.width)
      .map((v) => `${v.url} ${v.width}w`)
      .join(", ");
  return (
    <picture>
      {byType("image/avif") ? <source type="image/avif" srcSet={byType("image/avif")} sizes="100vw" /> : null}
      {byType("image/webp") ? <source type="image/webp" srcSet={byType("image/webp")} sizes="100vw" /> : null}
      <img
        src={slot.src}
        alt={slot.alt ?? ""}
        width={slot.width}
        height={slot.height}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        style={{ objectFit: "cover", objectPosition: object, width: "100%", height: "100%" }}
      />
    </picture>
  );
}

function PlaceholderTag({ label, spec, className }: { label: string; spec?: string; className?: string }) {
  return (
    <>
      <span className={className ?? "ptag"}>{label}</span>
      {spec ? <span className="pspec">{spec}</span> : null}
    </>
  );
}

/** A landscape frame (candid or group photograph). Returns null in production while it is a placeholder. */
function LandscapeFrame({
  slot,
  what,
  spec,
  labels,
  mode,
}: {
  slot: ResolvedSlot;
  what: string;
  spec: string;
  labels: AboutLabels;
  mode: AboutMode;
}) {
  if (slot.status === "real") {
    return (
      <figure className="ab-fig" style={{ aspectRatio: "3 / 2", overflow: "hidden" }}>
        <RealPhoto slot={slot} />
      </figure>
    );
  }
  if (mode.isProduction) return null;
  return (
    <figure className="ab-fig">
      <div
        className="ph p2"
        role="img"
        aria-label={fill(labels.placeholderFor, { what })}
        style={{ aspectRatio: "3 / 2" }}
      >
        <PlaceholderTag label={labels.placeholderPhoto} spec={spec} />
      </div>
    </figure>
  );
}

function FounderCard({
  founder,
  number,
  labels,
  mode,
}: {
  founder: ResolvedFounder;
  number: number;
  labels: AboutLabels;
  mode: AboutMode;
}) {
  const href = founder.bio && mode.storyHref ? mode.storyHref(founder.slug) : undefined;
  const portrait =
    founder.photo.status === "real" ? (
      <div className="ph-real" style={{ aspectRatio: "4 / 5" }}>
        <RealPhoto slot={founder.photo} />
      </div>
    ) : (
      <div className="ph" role="img" aria-label={fill(labels.portraitOf, { name: founder.name })}>
        {/* the initials tile: decorative, because the name is in the heading */}
        <span className="ini" aria-hidden="true">
          {initials(founder.name)}
        </span>
        {mode.isProduction ? null : (
          <PlaceholderTag label={`${labels.placeholderPhoto} · 4:5`} className="ptag pos" />
        )}
      </div>
    );

  return (
    <li className="fcard brackets-reveal" data-testid="founder-card">
      {portrait}
      <div className="fb">
        <p className="cnum">{fill(labels.founderNumber, { n: String(number).padStart(2, "0") })}</p>
        <h3 className="fname">{founder.name}</h3>
        {!founder.approved && !mode.isProduction ? <p className="unconfirmed">{labels.unconfirmed}</p> : null}
        <p className="frole">{founder.roleTitle}</p>
        {founder.roleFocus ? <p className="frole f2">{founder.roleFocus}</p> : null}
        <p className="fintro">{founder.intro}</p>
        {founder.links && founder.links.length > 0 ? (
          <ul className="flinks" aria-label={fill(labels.socialLinks, { name: founder.name })}>
            {founder.links.map((l) => (
              <li key={l.type}>
                <a className="flink" href={l.url} rel="noopener noreferrer" target="_blank">
                  {LINK_LABELS[l.type]}
                  <ExternalIcon aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        {href ? (
          <Link className="cgo fstory" href={href}>
            {labels.readStory}
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </li>
  );
}

/**
 * The Our Story page, Layout A (owner's choice), built only from props: the client's copy comes in as
 * content, the few furniture words come in as labels. Five sections in the client's order: opening band
 * and story, The Beginning, Our Vision, Meet The Founders, What We Believe. One h1, h2 for the section
 * headlines, h3 for the vision points, founder names and belief titles; small labels are paragraphs.
 */
export function AboutView({
  about,
  people,
  labels,
  mode,
}: {
  about: ResolvedAbout;
  people: ResolvedFounder[];
  labels: AboutLabels;
  mode: AboutMode;
}) {
  const { story, beginning, vision, founders, beliefs } = about;
  const [lead, ...restStory] = story.paragraphs;
  const candid = beginning.candid.status === "real" || !mode.isProduction;
  const group = founders.groupPhoto.status === "real" || !mode.isProduction;
  const lang = about.fellBack ? "en" : undefined;

  return (
    <div className="ab" lang={lang}>
      {/* ---------------- 1. Our Story ---------------- */}
      <section aria-labelledby="about-h1">
        <div
          className="about-band"
          style={
            {
              "--scrim-wide": scrimCss(SCRIM_WIDE),
              "--scrim-narrow": scrimCss(SCRIM_NARROW),
            } as React.CSSProperties
          }
        >
          <div className="about-band-img" aria-hidden="true">
            {story.background.status === "real" ? <RealPhoto slot={story.background} eager /> : null}
          </div>
          <div className="about-scrim" aria-hidden="true" />
          {story.background.status === "placeholder" && !mode.isProduction ? (
            <span className="ptag ptag-top">{`${labels.placeholderPhoto} · ${labels.specBackground}`}</span>
          ) : null}
          <div className="about-band-in wrap">
            <p className="type-eyebrow" data-band="mist">
              {story.label}
            </p>
            <h1 id="about-h1" className="type-display" data-band="light">
              <Emph text={story.headline} />
            </h1>
            <p className="about-sub" data-band="light">
              {story.subline}
            </p>
          </div>
        </div>
        <div className="sec about-tight" data-reveal>
          <div className="about-body wrap">
            <p className="ab-lead type-lead">{lead}</p>
            <div className="ab-cols">
              {restStory.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 2. The Beginning ---------------- */}
      <section className="sec sec-alt" aria-labelledby="about-h2-beginning">
        <div className={candid ? "ab-split wrap" : "ab-split ab-split-text wrap"} data-reveal>
          <div className="ab-head">
            <p className="type-eyebrow">{beginning.label}</p>
            <h2 id="about-h2-beginning" className="type-h2">
              <Emph text={beginning.headline} />
            </h2>
          </div>
          <LandscapeFrame
            slot={beginning.candid}
            what={labels.slotCandid}
            spec={labels.specCandid}
            labels={labels}
            mode={mode}
          />
          <div className="ab-paras">
            {beginning.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- 3. Our Vision ---------------- */}
      <section className="sec" aria-labelledby="about-h2-vision">
        <div className="wrap" data-reveal>
          <div className="sec-h">
            <div>
              <p className="type-eyebrow">{vision.label}</p>
              <h2 id="about-h2-vision" className="type-h2">
                <Emph text={vision.headline} />
              </h2>
            </div>
            <div className="ab-two">
              {vision.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
          <ol className="ab-pts">
            {vision.points.map((p, i) => (
              <li key={p.title}>
                <p className="cnum">{fill(labels.founderNumber, { n: String(i + 1).padStart(2, "0") })}</p>
                <h3 className="type-h3-lg">{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------- 4. Meet The Founders ---------------- */}
      <section className="sec sec-alt" aria-labelledby="about-h2-founders">
        <div className="wrap" data-reveal>
          <div className="sec-h">
            <div>
              <p className="type-eyebrow">{founders.label}</p>
              <h2 id="about-h2-founders" className="type-h2">
                <Emph text={founders.headline} />
              </h2>
            </div>
            <p className="sub">{founders.subline}</p>
          </div>
          <ul className="ab-fgrid" aria-label={labels.foundersList} data-count={people.length}>
            {people.map((f, i) => (
              <FounderCard key={f.slug} founder={f} number={i + 1} labels={labels} mode={mode} />
            ))}
          </ul>
          <div className={group ? "ab-gc" : "ab-gc ab-gc-text"}>
            <LandscapeFrame
              slot={founders.groupPhoto}
              what={labels.slotGroup}
              spec={labels.specGroup}
              labels={labels}
              mode={mode}
            />
            <p className="ab-close type-lead">
              <Emph text={founders.closingLine} />
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- 5. What We Believe ---------------- */}
      <section className="sec" aria-labelledby="about-h2-beliefs">
        <div className="wrap" data-reveal>
          <h2 id="about-h2-beliefs" className="type-h2">
            <Emph text={beliefs.headline} />
          </h2>
          <ul className="ab-bel">
            {beliefs.items.map((b) => (
              <li key={b.title}>
                <h3 className="type-h3-xl">{b.title}</h3>
                <p>{b.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
