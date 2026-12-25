import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CreatorDecision } from "@/components/admin/CreatorDecision";
import { Readiness } from "@/components/admin/Readiness";
import { Chip, Empty, PageHead, StatusChip, Tabs } from "@/components/admin/ui";
import { groupAreas } from "@/config/creator-studio";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { creatorFacts, minPortfolioItems, publicImage } from "@/lib/admin/creator-facts";
import { CREATOR_STATUS, one } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import type { PublicDetails } from "@/lib/creators/profile-rows";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Pages to approve", robots: { index: false, follow: false } };

const TABS = ["pending", "approved", "rejected", "suspended"] as const;

export default function PagesQueue({ searchParams }: PageProps<"/[lang]/admin/pages">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/[lang]/admin/pages">["searchParams"] }) {
  const locale = await getLocale();
  await requireRole("admin", localizedPath(locale, "/admin/pages"), locale);
  const q = await searchParams;
  const tab = TABS.find((t) => t === one(q.tab)) ?? "pending";

  const db = createAdminSupabase();
  const [{ data: creators }, { data: statuses }, minPhotos] = await Promise.all([
    db
      .from("creators")
      .select("id, user_id, slug, business_name, tagline, about, status, status_reason, public_details, is_demo, rights_declared_at, phone_confirmed_at, paused_at")
      .eq("status", tab)
      .order("updated_at", { ascending: tab === "pending" })
      .limit(30),
    db.from("creators").select("status").limit(2000),
    minPortfolioItems(),
  ]);
  const facts = await creatorFacts(creators ?? []);
  const count = (s: string) => (statuses ?? []).filter((r) => r.status === s).length;

  return (
    <>
      <PageHead title="Pages to approve">
        {count("pending")} waiting. Approving puts the page on the website. Photos are approved one by one under Photos to check.
      </PageHead>
      <Tabs
        label="Page status"
        current={tab}
        tabs={TABS.map((t) => ({ id: t, label: t === "pending" ? "Pending" : CREATOR_STATUS[t]!.label, n: count(t), href: `${localizedPath(locale, "/admin/pages")}?tab=${t}` }))}
      />
      {(creators ?? []).length === 0 ? <Empty>{tab === "pending" ? "Nothing is waiting." : "Nothing here."}</Empty> : null}
      {(creators ?? []).map((c) => {
        const d = (c.public_details ?? {}) as Partial<PublicDetails>;
        const f = facts.get(c.id);
        const live = c.status === "approved" && !c.paused_at && (c.is_demo || Boolean(f?.paidUntil));
        return (
          <section key={c.id} className="pt-card" aria-label={c.business_name}>
            <div className="pt-head">
              <h2>
                {c.business_name}
                {c.is_demo ? " (placeholder)" : ""}
              </h2>
              <StatusChip map={CREATOR_STATUS} status={c.status} />
              {c.paused_at ? <Chip>Hidden by the creator</Chip> : null}
            </div>
            {c.tagline ? <p className="pt-muted">{c.tagline}</p> : null}
            <Readiness facts={f} minPhotos={minPhotos} rightsDeclared={Boolean(c.rights_declared_at)} phoneConfirmed={Boolean(c.phone_confirmed_at)} isDemo={c.is_demo} />
            <dl className="pt-facts">
              <div>
                <dt>Based in</dt>
                <dd>{(d.bases ?? []).join(" and ") || "Not given"}</dd>
              </div>
              <div>
                <dt>Works in</dt>
                <dd>{groupAreas(d.areas ?? []).join("; ") || "Not given"}</dd>
              </div>
              <div>
                <dt>About</dt>
                <dd>{c.about ?? "Nothing written"}</dd>
              </div>
              {c.status_reason ? (
                <div>
                  <dt>Reason given</dt>
                  <dd>{c.status_reason}</dd>
                </div>
              ) : null}
            </dl>
            {f && f.thumbs.length > 0 ? (
              <ul className="pt-strip" aria-label="Approved photos">
                {f.thumbs.map((t) => (
                  <li key={t}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={publicImage(t)} alt="" loading="lazy" />
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="pt-row">
              <Link className="pt-link" href={localizedPath(locale, `/admin/creators/${c.id}`)}>
                Open the creator
              </Link>
              {live ? (
                <a className="pt-link" href={localizedPath(locale, `/creators/${f?.areaSlug ?? "raigad"}/${c.slug}`)}>
                  Open the public page
                </a>
              ) : null}
            </div>
            <CreatorDecision id={c.id} status={c.status} name={c.business_name} />
          </section>
        );
      })}
    </>
  );
}
