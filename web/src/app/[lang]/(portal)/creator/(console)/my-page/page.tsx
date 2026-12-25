import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MyPage } from "@/components/creator/my-page/MyPage";
import { PARTS, type Preview } from "@/components/creator/my-page/parts";
import { groupAreas, headline } from "@/config/creator-studio";
import { features } from "@/config/flags";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { loadBilling } from "@/lib/billing/load";
import { filledParts, sectionSummaries, type PageFacts } from "@/lib/creators/overview";
import { PAGE_SECTIONS, type PageSection } from "@/lib/creators/page-layout";
import { priceLine } from "@/lib/creators/price-line";
import { pageLinks } from "@/lib/creators/social-links";
import { loadWorkspace } from "@/lib/creators/workspace";
import { rupees, yearsSince } from "@/lib/studio-parse";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/styles/studio-mypage.css";

export const metadata: Metadata = { title: "My page" };

export default function MyPageRoute() {
  return (
    <Suspense fallback={null}>
      <Body />
    </Suspense>
  );
}

async function Body() {
  const locale = await getLocale();
  const at = (path: string) => localizedPath(locale, path);
  const user = await requireRole("creator", at("/creator/my-page"), locale);
  const w = await loadWorkspace(user.id);

  if (!w.creator || !w.profile) {
    return (
      <div className="mp">
        <header className="sx-head">
          <div>
            <h1>My page</h1>
            <p>There is no creator page for you yet. It is created when the team approves your application.</p>
          </div>
          <Link className="sx-btn sx-primary" href={at("/join")}>
            Go to your application
          </Link>
        </header>
      </div>
    );
  }

  const c = w.creator;
  const p = w.profile;
  const supabase = await createServerSupabase();
  const [b, { data: rows }] = await Promise.all([
    loadBilling(c.id),
    // Only the packages customers would see.
    supabase.from("packages").select("id, name, price_minor").eq("creator_id", c.id).eq("active", true).order("sort"),
  ]);
  const packages = rows ?? [];
  const paid = b.state === "active" || b.state === "ending";
  const reachable = c.status === "approved" && paid;

  const facts: PageFacts = {
    profile: p,
    services: w.services,
    styles: w.styles,
    approved: w.items.approved,
    pending: w.items.pending,
    rejected: w.items.rejected,
    total: w.items.total,
    videos: w.videos,
    minItems: w.minItems,
    packages: packages.length,
    hasLogo: Boolean(c.logoUrl),
    emailVerified: w.emailVerified,
  };

  const cover = w.photos.find((x) => x.id === c.coverId);
  const photos = cover ? [cover, ...w.photos.filter((x) => x !== cover)] : w.photos;
  const years = p.since ? yearsSince(p.since, new Date().getFullYear()) : null;
  const preview: Preview = {
    name: p.business || "Your name",
    logoUrl: c.logoUrl,
    coverUrl: photos[0]?.large ?? null,
    line: [headline(p.crafts), p.bases.join(" and "), years ? `${years} years` : ""].filter(Boolean).join(" · "),
    price: priceLine({ text: p.price, unit: p.unit, quoteOnly: p.quoteOnly }),
    enquire: features.enquiries ? "Enquire" : "Enquiries open soon",
    about: p.about.en,
    aboutMr: p.about.mr,
    services: w.services,
    styles: w.styles,
    photos: photos.map((x) => x.thumb),
    packages: packages.map((x) => ({ id: x.id, name: x.name, price: x.price_minor ? rupees(x.price_minor / 100) : "Price on request" })),
    courses: p.courses.filter((x) => x.name).map((x) => [x.name, x.length, x.fee].filter(Boolean).join(" · ")),
    teachNote: p.teachNote,
    gear: [...p.gear.cameras, ...p.gear.lenses, ...p.gear.lights],
    facts: [
      { label: "Speciality", value: p.speciality },
      { label: "Since", value: p.since },
      { label: "Team", value: p.team ? `${p.team} people` : "" },
      { label: "Works in", value: groupAreas(p.areas).join("; ") },
      { label: "Speaks", value: p.languages.join(", ") },
    ].filter((f) => f.value),
    links: pageLinks(p).map((l) => l.label),
  };

  return (
    <MyPage
      preview={preview}
      layout={c.layout}
      summaries={sectionSummaries(facts)}
      filled={filledParts(facts)}
      links={{
        edit: Object.fromEntries(PAGE_SECTIONS.map((s) => [s, at(PARTS[s].edit)])) as Record<PageSection, string>,
        logo: at("/creator/profile#logo"),
        name: at("/creator/profile#name"),
        photos: at("/creator/photos"),
      }}
      viewPath={reachable && !c.paused ? at(`/creators/${w.areaSlug ?? "raigad"}/${c.slug}`) : null}
      photos={w.photos}
      coverId={c.coverId}
      canPause={reachable}
      paused={c.paused}
    />
  );
}
