import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Chip, Empty, PageHead, Pager, SearchForm, StatusChip, Tabs } from "@/components/admin/ui";
import { isProduction } from "@/config/env";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { CREATOR_STATUS, TYPE_LABEL, one, searchTerm } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import { istDate } from "@/lib/dates";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Creators", robots: { index: false, follow: false } };

const PER_PAGE = 30;
const TABS = ["all", "draft", "pending", "approved", "suspended", "rejected"] as const;

export default function CreatorsPage({ searchParams }: PageProps<"/[lang]/admin/creators">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/[lang]/admin/creators">["searchParams"] }) {
  const locale = await getLocale();
  await requireRole("admin", localizedPath(locale, "/admin/creators"), locale);
  const q = await searchParams;
  const tab = TABS.find((t) => t === one(q.status)) ?? "all";
  const term = searchTerm(q.q);
  const page = Math.max(1, Number.parseInt(one(q.page), 10) || 1);
  const db = createAdminSupabase();

  let rows = db
    .from("creators")
    .select("id, slug, business_name, type, status, verification_level, is_demo, created_at", { count: "exact" });
  if (tab !== "all") rows = rows.eq("status", tab);
  if (term) rows = rows.or(`business_name.ilike.%${term}%,slug.ilike.%${term}%`);
  const [{ data, count }, { data: statuses }] = await Promise.all([
    rows.order("created_at", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    db.from("creators").select("status").limit(2000),
  ]);
  const total = (s: string) => (s === "all" ? (statuses?.length ?? 0) : (statuses ?? []).filter((r) => r.status === s).length);
  const base = localizedPath(locale, "/admin/creators");
  const href = (next: Record<string, string>) => `${base}?${new URLSearchParams({ status: tab, ...(term ? { q: term } : {}), ...next })}`;

  return (
    <>
      <PageHead title="Creators">Every creator profile, whatever its state. A profile is made by approving an application.</PageHead>
      <Tabs
        label="Status"
        current={tab}
        tabs={TABS.map((t) => ({ id: t, label: t === "all" ? "All" : CREATOR_STATUS[t]!.label, n: total(t), href: href({ status: t }) }))}
      />
      <SearchForm q={term} placeholder="Business name or page address" hidden={{ status: tab }} />
      {(data ?? []).length === 0 ? (
        <Empty>{term ? "Nothing matches." : "Nothing here."}</Empty>
      ) : (
        <ul className="pt-rows">
          {(data ?? []).map((c) => (
            <li key={c.id}>
              <Link href={localizedPath(locale, `/admin/creators/${c.id}`)}>
                <span className="pt-main-text">
                  <b>{c.business_name}</b>
                  <span>
                    {TYPE_LABEL[c.type] ?? c.type} · /{c.slug} · since {istDate(c.created_at)}
                  </span>
                </span>
                <span className="pt-row">
                  {c.is_demo && !isProduction ? <Chip tone="info">Demo</Chip> : null}
                  {c.verification_level === "verified" ? <Chip tone="ok">Verified</Chip> : null}
                  <StatusChip map={CREATOR_STATUS} status={c.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pages={Math.ceil((count ?? 0) / PER_PAGE)} href={(n) => href({ page: String(n) })} />
    </>
  );
}
