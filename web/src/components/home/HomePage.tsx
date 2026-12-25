import type { CSSProperties } from "react";
import { JoinGate } from "@/components/layout/JoinGate";
import Link from "next/link";
import {
  ArrowRightIcon,
  BrushIcon,
  CameraIcon,
  CheckCircleIcon,
  CheckIcon,
  FilmIcon,
  ScissorsIcon,
  SparklesIcon,
} from "@/components/ui/icons";
import { isDevLike } from "@/config/env";
import { features } from "@/config/flags";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { getHomeData, getDirectory } from "@/lib/catalog";
import { creatorHref } from "@/lib/catalog/filter";
import { CreatorCards } from "./CreatorCards";
import { Deck, type DeckCardData } from "./Deck";
import { EnquiryPreview } from "./EnquiryPreview";
import { Feed } from "./Feed";
import { HeroSearch } from "./HeroSearch";
import { HowItWorks } from "./HowItWorks";
import { PlacesGrid } from "./PlacesGrid";
import { StylesRow } from "./StylesRow";
import { TrustLadder } from "./TrustLadder";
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
  // Every creator's page, for the "View profile" link on a picture in the feed.
  const profileHrefs = Object.fromEntries(
    (await getDirectory()).listings.map((l) => [l.card.id, path(creatorHref(l.card))]),
  );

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
                action={discover ? path("/discover") : undefined}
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
                profileHrefs={profileHrefs}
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
            <CreatorCards
              creators={data.creators}
              hrefFor={(c) => path(creatorHref(c))}
            />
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
                seaLabel={t("home.places.sea")}
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------- how it works ---------------- */}
      <section id="how" aria-labelledby="how-h" className="sec">
        <div className="wrap">
          <div className="sec-h" data-reveal>
            <div>
              <p className="type-eyebrow">{t("home.how.eyebrow")}</p>
              <h2 id="how-h" className="type-h2">
                {t("home.how.title")}
              </h2>
            </div>
          </div>
          <div data-reveal>
            <HowItWorks
              steps={(["s1", "s2", "s3", "s4"] as const).map((k) => ({
                title: t(`home.how.${k}`),
                text: t(`home.how.${k}Text` as "home.how.s1Text"),
              }))}
              art={data.styles.slice(0, 9).map((s) => s.art)}
              copy={{
                compare: (["compare1", "compare2", "compare3", "compare4", "compare5"] as const).map((k) =>
                  t(`home.how.${k}`),
                ),
                send: t("home.how.send"),
                replied: t("home.how.replied"),
                pause: t("home.how.pause"),
                play: t("home.how.play"),
                stepsLabel: t("home.how.steps"),
              }}
            />
          </div>
          <div className="hw-enq" data-reveal>
            <EnquiryPreview
              towns={data.places.filter((p) => p.group === "raigad").map((p) => p.name)}
              copy={{
                eyebrow: t("home.enquiry.eyebrow"),
                title: t("home.enquiry.title"),
                lead: t("home.enquiry.lead"),
                tabsLabel: t("home.enquiry.tabs"),
                types: {
                  photography: t("home.enquiry.types.photography"),
                  films: t("home.enquiry.types.films"),
                  makeup: t("home.enquiry.types.makeup"),
                  salon: t("home.enquiry.types.salon"),
                },
                note: t("home.enquiry.previewNote"),
                consent: t("home.enquiry.consent"),
                button: t("home.enquiry.button"),
                stepOf: t("home.enquiry.stepOf"),
                review: t("home.enquiry.review"),
                reviewLead: t("home.enquiry.reviewLead"),
                back: t("home.enquiry.back"),
                next: t("home.enquiry.next"),
                reviewBtn: t("home.enquiry.reviewBtn"),
                needMore: t("home.enquiry.needMore"),
                optional: t("home.enquiry.optional"),
                summary: t("home.enquiry.summary"),
                summaryEmpty: t("home.enquiry.summaryEmpty"),
                recipients: t("home.enquiry.recipients"),
                chooseCreator: t("home.enquiry.chooseCreator"),
                noCreator: t("home.enquiry.noCreator"),
                creatorNote: t("home.enquiry.creatorNote"),
                otherTown: t("home.enquiry.otherTown"),
                otherTownPlaceholder: t("home.enquiry.otherTownPlaceholder"),
                edit: t("home.enquiry.edit"),
                startOver: t("home.enquiry.startOver"),
              }}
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
          <div data-reveal>
            <TrustLadder
              switchLabel={t("home.trust.switch")}
              laterLabel={t("home.trust.l3")}
              plusLabel={t("home.trust.plus")}
              art={data.styles[3]?.art ?? data.styles[0]?.art ?? "#1b2748"}
              levels={[
                {
                  tag: t("home.trust.l1"),
                  title: t("home.trust.t1"),
                  items: (["i1a", "i1b", "i1c", "i1d", "i1e"] as const).map((k) => t(`home.trust.${k}`)),
                },
                {
                  tag: t("home.trust.l2"),
                  title: t("home.trust.t2"),
                  items: (["i2a", "i2b", "i2c", "i2d", "i2e"] as const).map((k) => t(`home.trust.${k}`)),
                },
                {
                  tag: t("home.trust.l3"),
                  title: t("home.trust.t3"),
                  items: (["i3a", "i3b", "i3c"] as const).map((k) => t(`home.trust.${k}`)),
                },
              ]}
            />
          </div>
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
        <JoinGate>
        <section id="join" aria-labelledby="join-h" className="join">
          <span className="jn-glow" aria-hidden="true" />
          <div className="jn wrap">
            <div className="jn-copy" data-reveal>
              <p className="type-eyebrow">{t("home.join.eyebrow")}</p>
              <h2 id="join-h" className="type-h2">
                {t("home.join.titleBefore")} <em>{t("home.join.titleEm")}</em>.
              </h2>
              <ol className="jn-list">
                {(["b1", "b2", "b3"] as const).map((k, i) => (
                  <li key={k}>
                    <span className="jn-n" aria-hidden="true">
                      {i + 1}
                    </span>
                    {t(`home.join.${k}`)}
                  </li>
                ))}
              </ol>
              <div className="jn-cta">
                <Link href={joinHref} className="jn-btn">
                  {t("home.join.cta")}
                  <span aria-hidden="true">
                    <ArrowRightIcon />
                  </span>
                </Link>
                <Link href={path("/#trust")} className="jn-how">
                  {t("home.join.how")}
                </Link>
              </div>
            </div>

            {/* A picture of what a creator gets: their profile page, and an enquiry arriving. Decoration only. */}
            <div className="jn-art" aria-hidden="true" data-reveal>
              <div className="jn-card">
                <div className="jn-top">
                  <span className="jn-av" />
                  <span className="jn-who">
                    <b>{t("home.join.mockName")}</b>
                    <small>{t("home.join.mockRole")}</small>
                  </span>
                  <span className="jn-ok">
                    <CheckIcon />
                    {t("home.join.mockVerified")}
                  </span>
                </div>
                <div className="jn-works">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <div className="jn-tags">
                  <span>{t("home.join.mockTagA")}</span>
                  <span>{t("home.join.mockTagB")}</span>
                  <span>{t("home.join.mockTagC")}</span>
                </div>
              </div>
              <div className="jn-note">
                <span className="jn-ping" />
                <span>
                  <b>{t("home.join.mockNew")}</b>
                  <small>{t("home.join.mockNewText")}</small>
                </span>
              </div>
            </div>
          </div>
        </section>
        </JoinGate>
      ) : null}
    </ExploreProvider>
  );
}
