import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isDevLike } from "@/config/env";
import { allFeaturesOn } from "@/config/flags";
import { site } from "@/config/site";
import { getTranslator } from "@/i18n/messages";
import { contrastReport, type CheckResult } from "@/lib/color/contrast";
import { formatMoney } from "@/lib/money/format";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { TabBar } from "@/components/layout/TabBar";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Field } from "@/components/ui/Field";
import { ArrowRightIcon, CheckIcon, SearchIcon } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Style guide (developer only)",
  robots: { index: false, follow: false },
};

const SWATCHES = [
  ["surface", "Page"],
  ["surface-2", "Second surface"],
  ["card", "Card"],
  ["ink", "Text"],
  ["muted", "Muted text"],
  ["accent-text", "Accent text"],
  ["bracket", "Brackets (decoration)"],
  ["btn-bg", "Button"],
  ["danger", "Error"],
  ["ok", "Success"],
  ["warn", "Warning"],
] as const;

function Section({
  id,
  title,
  children,
  bleed,
}: {
  id: string;
  title: string;
  children?: React.ReactNode;
  /** Shown edge to edge under the heading, outside the page container (the real header spans the screen). */
  bleed?: React.ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-h`} className="border-t border-line py-12">
      <div className="wrap">
        <h2 id={`${id}-h`} className="mb-8 type-h2">
          {title}
        </h2>
        {children}
      </div>
      {bleed}
    </section>
  );
}

function Swatches() {
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 md:grid-cols-4">
      {SWATCHES.map(([token, label]) => (
        <li key={token} className="overflow-hidden rounded-card border border-line">
          <div className="h-14" style={{ background: `var(--${token})` }} />
          <div className="bg-card p-3 text-xs">
            <p className="font-medium text-ink">{label}</p>
            <p className="text-muted">--{token}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ContrastTable({ rows, caption }: { rows: CheckResult[]; caption: string }) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto">
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <caption className="mb-3 text-left type-label text-accent">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-muted">
            <th scope="col" className="py-2 pr-4 font-medium">
              Pair
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Needs
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Measured
            </th>
            <th scope="col" className="py-2 font-medium">
              Result
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.mode}-${r.label}`} className="border-b border-line">
              <th scope="row" className="py-2 pr-4 font-normal">
                {r.label}
              </th>
              <td className="py-2 pr-4">{r.min}:1</td>
              <td className="py-2 pr-4">{r.ratio.toFixed(2)}:1</td>
              <td className="py-2">{r.pass ? "pass" : "FAIL"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Developer-only reference page: tokens, type, controls and the full header and footer. Not in production. */
export default async function StyleGuidePage() {
  if (!isDevLike) notFound();
  const { t, locale } = await getTranslator();
  const css = readFileSync(join(process.cwd(), "src", "styles", "tokens.css"), "utf8");
  const report = contrastReport(css);

  return (
    <>
      <div className="wrap pt-10 pb-6">
        <p className="type-eyebrow">Developer only. Not shown on the production site.</p>
        <h1 className="mt-3 type-display">Style guide</h1>
        <p className="mt-4 max-w-2xl text-muted">
          Tokens, type, controls and the complete header, footer and phone tab bar (with every link switched
          on, so the fit can be checked). Use the theme button in the page header to flip the whole page.
          Current screen size:{" "}
          <strong className="font-semibold text-ink">
            <span className="sm:hidden">phone</span>
            <span className="hidden sm:inline md:hidden">tablet</span>
            <span className="hidden md:inline lg:hidden">laptop</span>
            <span className="hidden lg:inline xl:hidden">desktop</span>
            <span className="hidden xl:inline 2xl:hidden">wide</span>
            <span className="hidden 2xl:inline">ultra</span>
          </strong>
          .
        </p>
      </div>

      <Section
        id="header"
        title="Header with all six links"
        bleed={
          // Edge to edge and not clipped, exactly as the real header sits (the open menu hangs below it).
          <div data-testid="styleguide-header" className="relative border-y border-line [&_header]:static">
            <Header locale={locale} t={t} on={allFeaturesOn} labelSuffix=" (sample)" />
          </div>
        }
      >
        <p className="mb-4 max-w-2xl text-muted">
          A flat bar docked to the top with the logo in the middle (60px high on phones, 76px wider, so
          nothing below it moves). The logo types itself in, then clicks like a camera every few seconds (and
          when hovered). From 1100px the links sit on the left: Discover (the four home sections, in a glass
          panel that drops from the bar), Trust and Our Story; search, theme, shortlist and Join sit on the
          right. Below that the left holds the menu button and a full-screen menu carries the links. Clear
          over the page at the top, frosted glass once you scroll, with a golden reading line along its edge.
          Resize the window to check. Below, the sample spans the full screen like the real header.
        </p>
      </Section>

      <Section id="tabbar" title="Phone tab bar">
        <div className="max-w-[390px] overflow-hidden rounded-card border border-line">
          <TabBar locale={locale} t={t} on={allFeaturesOn} inline labelSuffix=" (sample)" />
        </div>
      </Section>

      <Section id="footer" title="Footer with all columns">
        <div className="overflow-hidden rounded-card border border-line">
          <Footer locale={locale} t={t} on={allFeaturesOn} reserveTabBar={false} labelSuffix=" (sample)" />
        </div>
      </Section>

      <Section id="colour" title="Colour (this page's current mode)">
        <Swatches />
        <p className="mt-6 max-w-2xl text-sm text-muted">
          Brackets and fills in the bracket colour are decoration only: steel on cloud is{" "}
          {report.find((r) => r.mode === "light" && r.fg === "bracket")?.ratio.toFixed(1)}:1, so it never
          carries small text. Text uses the accent text token.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div data-theme="light" className="rounded-card border border-line bg-surface p-6 text-ink">
            <p className="type-eyebrow">Light Editorial</p>
            <p className="mt-2 type-h3-card">Every moment deserves its frame.</p>
            <p className="mt-2 text-muted">Muted text on the page surface.</p>
            <Swatches />
          </div>
          <div data-theme="dark" className="rounded-card border border-line bg-surface p-6 text-ink">
            <p className="type-eyebrow">Dark Studio</p>
            <p className="mt-2 type-h3-card">Every moment deserves its frame.</p>
            <p className="mt-2 text-muted">Muted text on the page surface.</p>
            <Swatches />
          </div>
        </div>
      </Section>

      <Section id="contrast" title="Contrast, measured from tokens.css">
        <p className="mb-6 max-w-2xl text-muted">
          Text needs 4.5:1; edges, focus rings and decoration need 3:1. The same checks run as a unit test, so
          a change to a token that breaks one fails the build.
        </p>
        <div className="grid gap-10 lg:grid-cols-2">
          <ContrastTable rows={report.filter((r) => r.mode === "light")} caption="Light Editorial" />
          <ContrastTable rows={report.filter((r) => r.mode === "dark")} caption="Dark Studio" />
        </div>
        <div className="mt-10">
          <ContrastTable
            rows={report.filter((r) => r.mode === "both")}
            caption="Both modes (midnight bands)"
          />
        </div>
      </Section>

      <Section id="type" title="Type scale (Type B)">
        <div className="grid gap-8">
          <div>
            <p className="mb-2 type-label text-muted">type-display, headline face 500</p>
            <p className="type-display">
              Every Moment Deserves Its <em className="type-em">Frame.</em>
            </p>
          </div>
          <div>
            <p className="mb-2 type-label text-muted">type-h2</p>
            <p className="type-h2">Four worlds, one frame.</p>
          </div>
          <div>
            <p className="mb-2 type-label text-muted">type-h3-xl and type-h3-lg</p>
            <p className="type-h3-xl">Built together</p>
            <p className="mt-2 type-h3-lg">Discover</p>
          </div>
          <div>
            <p className="mb-2 type-label text-muted">type-lead</p>
            <p className="max-w-3xl type-lead">{site.tagline}</p>
          </div>
          <div>
            <p className="mb-2 type-label text-muted">type-h3-card</p>
            <p className="type-h3-card">Sample creator 01</p>
          </div>
          <div className="max-w-2xl">
            <p className="mb-2 type-label text-muted">type-body-lg (16px phone, 17px wider) and type-small</p>
            <p className="type-body-lg">
              Body text in Geist. Lines stay between 60 and 70 characters on wide screens, and form text is
              always 16px so phones do not zoom in.
            </p>
            <p className="mt-3 type-small text-muted">Small text, 14px, for captions and helper lines.</p>
          </div>
          <div>
            <p className="type-eyebrow">Photography • Films • Beauty • Creative (type-eyebrow)</p>
          </div>
          <div>
            <p className="mb-2 type-label text-muted">Money (integer paise, Indian grouping)</p>
            <p className="type-body">
              {formatMoney(12_500_000)} · {formatMoney(150_050)} · {formatMoney(99_900)}
            </p>
          </div>
        </div>
      </Section>

      <Section id="controls" title="Buttons, chips and fields">
        <div className="grid gap-10 md:grid-cols-2">
          <div className="flex flex-col items-start gap-6">
            <div className="flex flex-wrap gap-3">
              <Button>Primary</Button>
              <Button variant="outline">Outline</Button>
              <ButtonLink href="#colour">
                Link button <ArrowRightIcon />
              </ButtonLink>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Chip examples">
              <Chip pressed>All</Chip>
              <Chip pressed={false}>Photography</Chip>
              <Chip pressed={false}>Films</Chip>
              <Chip>
                <SearchIcon className="mr-1 inline" /> Plain action
              </Chip>
            </div>
            <p className="flex items-center gap-2 text-sm text-ok">
              <CheckIcon /> Success message colour
            </p>
          </div>
          <form className="grid gap-4" aria-label="Field examples" noValidate>
            <Field label="Full name" name="name" autoComplete="name" required />
            <Field
              label="Mobile number"
              name="mobile"
              inputMode="tel"
              autoComplete="tel"
              hint="With country code, for example +91."
            />
            <Field label="Event date" name="date" error="Please choose a date." defaultValue="" />
          </form>
        </div>
      </Section>

      <Section id="cards" title="Cards and brackets">
        <div className="grid gap-5 md:grid-cols-3">
          <Card className="p-6">
            <p className="type-eyebrow">Card</p>
            <p className="mt-2 type-h3-card">Sharp, hairline, flat</p>
            <p className="mt-2 text-sm text-muted">3px radius, no shadow, no pills.</p>
          </Card>
          <Card className="brackets p-6" style={{ ["--bk-size" as string]: "26px" }}>
            <p className="type-eyebrow">Static brackets</p>
            <p className="mt-2 type-h3-card">Viewfinder corners</p>
            <p className="mt-2 text-sm text-muted">Top-left and bottom-right, decoration only.</p>
          </Card>
          <Card className="brackets-reveal p-6">
            <p className="type-eyebrow">Hover or focus</p>
            <p className="mt-2 type-h3-card">Revealed brackets</p>
            <a
              href="#cards"
              className="mt-2 inline-block py-3 text-sm text-accent underline underline-offset-4"
            >
              Focus this link
            </a>
          </Card>
        </div>
        <div
          className="brackets mt-8 grid h-40 place-items-center bg-midnight text-on-midnight"
          style={{
            ["--bk-size" as string]: "40px",
            ["--bk-stroke" as string]: "3px",
            ["--bk-inset" as string]: "16px",
            ["--bk-color" as string]: "var(--platinum)",
          }}
        >
          <p className="type-eyebrow text-mist">Midnight band with platinum brackets (40px)</p>
        </div>
      </Section>

      <Section id="grid" title="Grid and spacing">
        <p className="mb-4 max-w-2xl text-muted">
          Twelve columns with a 20px gap inside the page container (1240px, 1440px from 1920px wide). Spacing
          steps: 8, 16, 24, 32, 40, 48, 64, 80, 96, 128.
        </p>
        <div className="grid grid-cols-4 gap-5 md:grid-cols-12">
          {Array.from({ length: 12 }, (_, i) => (
            <div
              key={i}
              className="grid h-12 place-items-center rounded-card bg-surface-2 text-xs text-muted"
            >
              {i + 1}
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
