import type { CSSProperties } from "react";
import Link from "next/link";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import {
  ArrowRightIcon,
  BrushIcon,
  CameraIcon,
  CheckCircleIcon,
  CheckIcon,
  FilmIcon,
  PinIcon,
  ScissorsIcon,
  SparklesIcon,
  VerifiedIcon,
} from "@/components/ui/icons";
import { isDevLike } from "@/config/env";
import { features } from "@/config/flags";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { formatMoney } from "@/lib/money/format";
import { getHomeData } from "@/lib/catalog";
import { Deck, type DeckCardData } from "./Deck";
import { EnquiryPreview } from "./EnquiryPreview";
import { Feed } from "./Feed";
import { HeroSearch } from "./HeroSearch";
import { PlacesGrid } from "./PlacesGrid";
import { SaveButton } from "./SaveButton";
import { StylesRow } from "./StylesRow";
import { STYLE_TONES } from "@/config/style-tones";
import type { MessageKey } from "@/i18n/translator";
import { CategoryAction } from "./CategoryAction";
import { ExploreProvider } from "./ExploreContext";

/** The logo's icon for a category, by its address: camera, film, brush, scissors. */
function categoryIcon(slug: string) {
  if (slug.includes("photo")) return CameraIcon;
  if (slug.includes("film") || slug.includes("video")) return FilmIcon;
  if (slug.includes("beauty") || slug.includes("makeup")) return BrushIcon;
  if (slug.includes("salon")) return ScissorsIcon;
  return SparklesIcon;
}

/**
 * The home page, in the order of the approved preview: hero (style deck and search), inspiration feed,
 * categories, discover by style, featured creators, popular locations, how it works, trust, Join as a
 * Creator. A section whose data is empty is left out, and a link to a page that does not exist yet is
 * never drawn (the `discover` and `creatorSignup` switches in config/flags.ts decide).
 */
export async function HomePage({ variant }: { variant: number }) {
  const { t, locale } = await getTranslator();
  const data = await getHomeData();
  const path = (p: string) => localizedPath(locale, p);
  const discover = features.discover;
  const joinHref = features.creatorSignup ? path("/join") : undefined;

  const deckCards: DeckCardData[] = data.styles.map((s) => ({
    slug: s.slug,
    name: s.name,
    chip: s.chip,
    familyLabel: s.familyLabel,
    art: s.art,
    href: discover ? path(`/discover?style=${s.slug}`) : undefined,
  }));

  // "Photography • Films • Beauty • Creative": the four crafts, drawn as small chips with their own icons.
  const crafts = t("home.eyebrow")
    .split("•")
    .map((part) => part.trim())
    .filter(Boolean);
  // The same four icons as the animated logo: camera, film, brush, scissors.
  const craftIcons = [CameraIcon, FilmIcon, BrushIcon, ScissorsIcon];

  return (
    <ExploreProvider>
      {/* ---------------- hero ---------------- */}
      <div className="hero-stage">
        <div className="hero-aura" aria-hidden="true">
          <i />
        </div>
        <section aria-labelledby="hero-h1" className="hero wrap" id="top">
          <div className="hl-plate">
            <div className="hl-top">
              {crafts.length === craftIcons.length ? (
                <ul className="hero-crafts">
                  {crafts.map((label, i) => {
                    const Icon = craftIcons[i] as (typeof craftIcons)[number];
                    return (
                      <li key={label}>
                        <Icon aria-hidden="true" />
                        {label}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="type-eyebrow">{t("home.eyebrow")}</p>
              )}
              <h1 id="hero-h1" className="hero-h1 type-display">
                {t("home.h1Before")} <em>{t("home.h1Em")}</em> {t("home.h1After")}
              </h1>
              <p className="lead">{t("home.lead")}</p>
            </div>
            <div className="hl-srch">
              <HeroSearch
                suggestions={data.suggestions}
                popular={data.popular}
                copy={{
                  label: t("home.search.label"),
                  placeholder: t("home.search.placeholder"),
                  button: t("home.search.button"),
                  popularLabel: t("home.search.popular"),
                  groupPopular: t("home.search.groupPopular"),
                  groupServices: t("home.search.groupServices"),
                  groupStyles: t("home.search.groupStyles"),
                  groupPlaces: t("home.search.groupPlaces"),
                  noMatch: t("home.search.noMatch"),
                  soon: t("home.search.soon"),
                }}
              />
            </div>
          </div>
          <Deck
            cards={deckCards}
            variant={variant}
            region={data.region}
            copy={{
              region: t("home.deck.region"),
              prev: t("home.deck.prev"),
              next: t("home.deck.next"),
              goTo: t("home.deck.goTo"),
              styleLabel: t("home.deck.styleLabel"),
              showStyle: t("home.deck.showStyle"),
              status: t("home.deck.status"),
              explore: t("home.deck.explore"),
            }}
          />
        </section>
      </div>

      {/* ---------------- inspiration feed ---------------- */}
      {data.sections.feed ? (
        <section id="feed" aria-labelledby="feed-h" className="sec sec-alt feed-sec">
          <div className="wrap">
            <div className="sec-h" data-reveal>
              <div>
                <p className="type-eyebrow">{t("home.feed.eyebrow")}</p>
                <h2 id="feed-h" className="type-h2">
                  {t("home.feed.titleBefore")} <em>{t("home.feed.titleEm")}</em> {t("home.feed.titleAfter")}
                </h2>
              </div>
              <p className="sub">{t("home.feed.sub")}</p>
            </div>
            {data.hasDemo && isDevLike ? <p className="demo-note">{t("home.demoNote")}</p> : null}
            <div data-reveal>
              <Feed
                tiles={data.feed}
                chips={data.categories.map((c) => ({ slug: c.slug, label: c.shortName }))}
                discoverHref={discover ? path("/discover") : undefined}
                profileHref={discover ? (id) => path(`/creators/${id}`) : undefined}
                copy={{
                  filter: t("home.feed.filter"),
                  all: t("home.feed.all"),
                  open: t("home.feed.open"),
                  save: t("home.feed.save"),
                  remove: t("home.feed.remove"),
                  seeAll: t("home.feed.seeAll"),
                  peek: t("home.feed.peek"),
                  close: t("home.feed.close"),
                  viewProfile: t("home.feed.viewProfile"),
                  saveButton: t("home.feed.saveButton"),
                  removeButton: t("home.feed.removeButton"),
                  demo: t("home.demoLabel"),
                  more: t("home.feed.more"),
                  prev: t("home.feed.prev"),
                  next: t("home.feed.next"),
                  count: t("home.feed.count"),
                  jump: t("home.feed.jump"),
                }}
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------- categories ---------------- */}
      {data.sections.categories ? (
        <section id="categories" aria-labelledby="categories-h" className="sec cats-sec">
          <div className="wrap">
            <div className="sec-h" data-reveal>
              <div>
                <p className="type-eyebrow">{t("home.categories.eyebrow")}</p>
                <h2 id="categories-h" className="type-h2">
                  {t("home.categories.titleBefore")} <em>{t("home.categories.titleEm")}</em>{" "}
                  {t("home.categories.titleAfter")}
                </h2>
              </div>
              <p className="sub">{t("home.categories.sub")}</p>
            </div>
            <ol className="chaps">
              {data.categories.map((c, i) => {
                const Icon = categoryIcon(c.slug);
                const label = t("home.categories.cta", { name: c.name });
                const cta =
                  discover || data.sections.feed ? (
                    discover ? (
                      <Link className="chap-cta" href={path(`/c/${c.slug}`)}>
                        {label}
                        <ArrowRightIcon aria-hidden="true" />
                      </Link>
                    ) : (
                      <CategoryAction slug={c.slug} className="chap-cta">
                        {label}
                        <ArrowRightIcon aria-hidden="true" />
                      </CategoryAction>
                    )
                  ) : null;
                const no = String(i + 1).padStart(2, "0");
                return (
                  <li
                    key={c.id}
                    className={i % 2 === 1 ? "chap chap-r" : "chap"}
                    style={{ "--i": i } as CSSProperties}
                  >
                    <div className="chap-card">
                      <div className="chap-art" style={{ background: c.art }}>
                        <span className="chap-scrim" aria-hidden="true" />
                        <span className="chap-chip" aria-hidden="true">
                          <Icon />
                          {t("home.categories.of", {
                            n: no,
                            total: String(data.categories.length).padStart(2, "0"),
                          })}
                        </span>
                      </div>
                      <div className="chap-body">
                        <p className="chap-no" aria-hidden="true">
                          {no}
                        </p>
                        <h3 className="chap-nm">{c.name}</h3>
                        <p className="chap-count">
                          {t("home.categories.count", { n: String(c.services.length) })}
                        </p>
                        <ul
                          className="chap-tags"
                          tabIndex={0}
                          aria-label={t("home.categories.servicesOf", { name: c.name })}
                        >
                          {c.services.map((sv) => (
                            <li key={sv}>{sv}</li>
                          ))}
                        </ul>
                        {cta}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      ) : null}

      {/* ---------------- discover by style ---------------- */}
      {data.sections.styles ? (
        <section id="styles" aria-labelledby="styles-h" className="sec sec-alt styles-sec">
          <div className="wrap">
            <div className="sec-h" data-reveal>
              <div>
                <p className="type-eyebrow">{t("home.styles.eyebrow")}</p>
                <h2 id="styles-h" className="type-h2">
                  {t("home.styles.titleBefore")} <em>{t("home.styles.titleEm")}</em>
                </h2>
              </div>
            </div>
            <div data-reveal>
              <StylesRow
                styles={data.styles.map((s) => ({
                  slug: s.slug,
                  name: s.name,
                  family: s.family,
                  art: s.art,
                  href: discover ? path(`/discover?style=${s.slug}`) : undefined,
                  words: s.slug in STYLE_TONES ? t(`home.styles.traits.${s.slug}` as MessageKey) : undefined,
                  tone: STYLE_TONES[s.slug],
                }))}
                copy={{
                  families: t("home.styles.families"),
                  photo: t("home.styles.photo"),
                  beauty: t("home.styles.beauty"),
                  explore: t("home.styles.explore"),
                  preview: t("home.styles.preview"),
                  previewCaption: t("home.styles.previewCaption"),
                  photoShort: t("home.styles.photoShort"),
                  beautyShort: t("home.styles.beautyShort"),
                  layout: t("home.styles.layout"),
                  layoutStrip: t("home.styles.layoutStrip"),
                  layoutAll: t("home.styles.layoutAll"),
                  light: t("home.styles.light"),
                  contrast: t("home.styles.contrast"),
                  warmth: t("home.styles.warmth"),
                }}
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------- featured creators ---------------- */}
      {data.sections.creators ? (
        <section id="creators" aria-labelledby="creators-h" className="sec">
          <div className="wrap">
            <div className="sec-h" data-reveal>
              <div>
                <p className="type-eyebrow">{t("home.creators.eyebrow")}</p>
                <h2 id="creators-h" className="type-h2">
                  {t("home.creators.title")}
                </h2>
              </div>
              <p className="sub">{t("home.creators.sub")}</p>
            </div>
            <ul className="cgrid" data-reveal="stagger" tabIndex={0} aria-labelledby="creators-h">
              {data.creators.map((c) => (
                <li key={c.id} className="ccard">
                  <div className="cmedia">
                    <div className="cm1" style={{ background: c.art[0] }} />
                    <div style={{ background: c.art[1] }} />
                    <div style={{ background: c.art[2] }} />
                    {c.isDemo ? <span className="demo-tag">{t("home.demoLabel")}</span> : null}
                    <span className="crole">{c.role}</span>
                    <SaveButton
                      creator={{ id: c.id, name: c.name, art: c.art[0] }}
                      saveLabel={t("home.creators.save", { name: c.name })}
                      removeLabel={t("home.creators.remove", { name: c.name })}
                    />
                    <span className="cbr" aria-hidden="true" />
                  </div>
                  <div className="cbody">
                    <p className="cnum">
                      {t("home.creators.number", { n: String(c.number).padStart(2, "0") })}
                    </p>
                    <div>
                      <h3 className="cname">{c.name}</h3>
                      {c.town ? (
                        <p className="sub2">
                          <PinIcon aria-hidden="true" />
                          {c.town}
                        </p>
                      ) : null}
                    </div>
                    {c.services.length > 0 ? (
                      <ul className="ctags">
                        {c.services.slice(0, 2).map((s) => (
                          <li key={s} className="ctag">
                            {s}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <p className="vb">
                      {c.verified ? (
                        <VerifiedIcon aria-hidden="true" />
                      ) : (
                        <CheckCircleIcon aria-hidden="true" />
                      )}
                      {c.badge}
                    </p>
                    <div className="cfoot">
                      {c.fromPriceMinor !== null ? (
                        <span className="price">
                          {t("home.creators.from")} <b>{formatMoney(c.fromPriceMinor)}</b>
                        </span>
                      ) : (
                        <span className="new">{t("home.creators.new")}</span>
                      )}
                      {discover ? (
                        <Link className="cgo" href={path(`/creators/${c.slug}`)}>
                          {t("home.creators.view")}
                          <ArrowRightIcon aria-hidden="true" />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* ---------------- popular locations ---------------- */}
      {data.sections.locations && data.region ? (
        <section id="locations" aria-labelledby="locations-h" className="sec sec-alt">
          <div className="wrap">
            <div className="sec-h" data-reveal>
              <div>
                <p className="type-eyebrow">{t("home.places.eyebrow")}</p>
                <h2 id="locations-h" className="type-h2">
                  {t("home.places.title")}
                </h2>
              </div>
            </div>
            <div data-reveal>
              <PlacesGrid
                places={data.places.map((p) => ({
                  slug: p.slug,
                  name: p.name,
                  group: p.group,
                  art: p.art,
                  href: discover ? path(`/locations/${p.slug}`) : undefined,
                }))}
                regionName={data.region}
                nearbyLabel={t("home.places.nearby")}
                regionGroupLabel={t("home.places.region")}
                browseLabel={t("home.places.browse")}
                browseInLabel={t("home.places.browseIn")}
                notListed={t("home.places.notListed")}
                notListedText={t("home.places.notListedText")}
                joinHref={joinHref}
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------- how it works ---------------- */}
      <section id="how" aria-labelledby="how-h" className="sec">
        <div className="how wrap">
          <div data-reveal>
            <p className="type-eyebrow">{t("home.how.eyebrow")}</p>
            <h2 id="how-h" className="type-h2" style={{ marginTop: 12 }}>
              {t("home.how.title")}
            </h2>
            <ol className="steps">
              {(["s1", "s2", "s3", "s4"] as const).map((k, i) => (
                <li key={k} className="step">
                  <span className="n" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <h3>{t(`home.how.${k}`)}</h3>
                    <p>{t(`home.how.${k}Text` as "home.how.s1Text")}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div data-reveal>
            <EnquiryPreview
              eyebrow={t("home.enquiry.eyebrow")}
              tabsLabel={t("home.enquiry.tabs")}
              note={t("home.enquiry.previewNote")}
              consent={t("home.enquiry.consent")}
              button={t("home.enquiry.button")}
              showFields={t("home.enquiry.showFields")}
              hideFields={t("home.enquiry.hideFields")}
              types={[
                {
                  label: t("home.enquiry.types.wedding"),
                  fields: [
                    ["Full name", "Your name"],
                    ["Mobile number", "+91"],
                    ["Event type", "Type of event"],
                    ["Event date", "DD / MM / YYYY"],
                    ["Event location", "Venue or town"],
                    ["Approximate budget", "₹"],
                    ["Coverage needed", "What to cover"],
                    ["Preferred style", "Pick a style"],
                  ].map(([label, placeholder]) => ({
                    label: label as string,
                    placeholder: placeholder as string,
                  })),
                },
                {
                  label: t("home.enquiry.types.bridal"),
                  fields: [
                    ["Full name", "Your name"],
                    ["Mobile number", "+91"],
                    ["Makeup type", "HD, airbrush"],
                    ["Event date", "DD / MM / YYYY"],
                    ["Event location", "Venue or town"],
                    ["Home service?", "Yes or no"],
                    ["Approximate budget", "₹"],
                    ["Preferred style", "Pick a style"],
                  ].map(([label, placeholder]) => ({
                    label: label as string,
                    placeholder: placeholder as string,
                  })),
                },
                {
                  label: t("home.enquiry.types.salon"),
                  fields: [
                    ["Full name", "Your name"],
                    ["Mobile number", "+91"],
                    ["Services", "Hair, skin, nails"],
                    ["Preferred date and time", "DD / MM, morning or evening"],
                    ["At the salon or at home?", "Salon or home visit"],
                    ["Anything we should know", "Allergies, references"],
                  ].map(([label, placeholder]) => ({
                    label: label as string,
                    placeholder: placeholder as string,
                  })),
                },
              ]}
            />
          </div>
        </div>
      </section>

      {/* ---------------- trust ---------------- */}
      <section id="trust" aria-labelledby="trust-h" className="sec sec-alt">
        <div className="wrap">
          <div className="sec-h" data-reveal>
            <div>
              <p className="type-eyebrow">{t("home.trust.eyebrow")}</p>
              <h2 id="trust-h" className="type-h2">
                {t("home.trust.title")}
              </h2>
            </div>
            <p className="sub">{t("home.trust.sub")}</p>
          </div>
          <ul className="tgrid" data-reveal="stagger" tabIndex={0} aria-labelledby="trust-h">
            {(
              [
                ["l1", "t1", "d1"],
                ["l2", "t2", "d2"],
                ["l3", "t3", "d3"],
              ] as const
            ).map(([l, h, d]) => (
              <li key={h} className="tcard">
                <p className="lv">{t(`home.trust.${l}`)}</p>
                <h3>{t(`home.trust.${h}`)}</h3>
                <p className="d">{t(`home.trust.${d}`)}</p>
              </li>
            ))}
          </ul>
          <ul className="pledge" data-reveal>
            {(["p1", "p2"] as const).map((k) => (
              <li key={k}>
                <CheckCircleIcon aria-hidden="true" />
                {t(`home.trust.${k}`)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- Join as a Creator (built now, shown when /join exists in M3a) ---------------- */}
      {joinHref ? (
        <section id="join" aria-labelledby="join-h" className="join">
          <div className="jg wrap">
            <div data-reveal>
              <p className="type-eyebrow">{t("home.join.eyebrow")}</p>
              <h2 id="join-h" className="type-h2">
                {t("home.join.titleBefore")} <em>{t("home.join.titleEm")}</em>.
              </h2>
              <div className="jb">
                <ButtonLink href={joinHref} className="btn-plat">
                  {t("home.join.cta")}
                </ButtonLink>
                <Link href={path("/#trust")} className={buttonClass("outline", "btn-on")}>
                  {t("home.join.how")}
                </Link>
              </div>
            </div>
            <ul className="jl" data-reveal>
              {(["b1", "b2", "b3"] as const).map((k) => (
                <li key={k}>
                  <CheckIcon aria-hidden="true" />
                  {t(`home.join.${k}`)}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* ---------------- developer panel: development and staging only ---------------- */}
      {isDevLike ? (
        <aside aria-label={t("dev.statusLabel")} className="wrap pb-10">
          <div className="max-w-xl rounded-card border border-line bg-card p-5 text-sm text-muted">
            <p className="mb-2 type-label text-accent">{t("dev.statusLabel")}</p>
            <p>{t("dev.statusText")}</p>
            <ul className="mt-3 flex list-none flex-col gap-1 p-0">
              {(
                [
                  ["/dev/styleguide", t("dev.styleGuideLink")],
                  ["/sign-in", t("dev.signInLink")],
                  ["/dev/outbox", t("dev.outboxLink")],
                ] as const
              ).map(([p, label]) => (
                <li key={p}>
                  <Link
                    href={path(p)}
                    className="inline-flex min-h-[44px] items-center text-ink underline underline-offset-4 hover:text-accent"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      ) : null}
    </ExploreProvider>
  );
}
