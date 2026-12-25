import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Empty, PageHead, Pager, SearchForm, StatusChip, Tabs } from "@/components/admin/ui";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { APPLICATION_STATUS, one, searchTerm } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import { CRAFT_VALUES } from "@/lib/creators/application";
import { applicationRef, istDate } from "@/lib/dates";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Creator applications",
  robots: { index: false, follow: false },
};

const PER_PAGE = 25;
const TABS = [
  { id: "all", label: "All" },
  { id: "submitted", label: "Pending verification" },
  { id: "changes_requested", label: "Changes requested" },
  { id: "approved", label: "Approved" },
  { id: "declined", label: "Declined" },
  { id: "withdrawn", label: "Withdrawn" },
];
const CRAFT_NAME: Record<string, string> = { photography: "Photography", videography: "Videography", makeup: "Makeup", salon: "Salon and parlour" };

export default function ApplicationsPage({ searchParams }: PageProps<"/[lang]/admin/applications">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/[lang]/admin/applications">["searchParams"] }) {
  const locale = await getLocale();
  await requireRole("admin", localizedPath(locale, "/admin/applications"), locale);
  const q = await searchParams;
  const tab = TABS.some((t) => t.id === one(q.tab)) ? one(q.tab) : "submitted";
  const term = searchTerm(q.q);
  const craft = (CRAFT_VALUES as readonly string[]).includes(one(q.craft)) ? one(q.craft) : "";
  const page = Math.max(1, Number.parseInt(one(q.page), 10) || 1);
  const db = createAdminSupabase();

  let rows = db
    .from("creator_applications")
    .select("id, status, business_name, contact_name, contact_phone, crafts, submitted_at, revision_count", { count: "exact" });
  if (tab !== "all") rows = rows.eq("status", tab);
  if (craft) rows = rows.contains("crafts", [craft]);
  if (term) {
    // A reference (FSA-1A2B3C4D) is the start of the id.
    const ref = /^fsa[-\s]?([0-9a-f]{8})$/i.exec(term)?.[1]?.toLowerCase();
    if (ref) rows = rows.gte("id", `${ref}-0000-0000-0000-000000000000`).lte("id", `${ref}-ffff-ffff-ffff-ffffffffffff`);
    else {
      const digits = term.replace(/\D/g, "");
      const match = [`business_name.ilike.%${term}%`, `contact_name.ilike.%${term}%`];
      if (digits.length >= 4) match.push(`contact_phone.ilike.%${digits}%`);
      rows = rows.or(match.join(","));
    }
  }
  const [{ data, count }, { data: statuses }] = await Promise.all([
    rows.order("submitted_at", { ascending: tab === "submitted" }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    db.from("creator_applications").select("status").limit(2000),
  ]);
  const totals = new Map<string, number>();
  for (const s of statuses ?? []) totals.set(s.status, (totals.get(s.status) ?? 0) + 1);

  const href = (next: Record<string, string>) => {
    const params = new URLSearchParams({ tab, ...(term ? { q: term } : {}), ...(craft ? { craft } : {}), ...next });
    return `${localizedPath(locale, "/admin/applications")}?${params}`;
  };

  return (
    <>
      <PageHead title="Creator applications">
        {totals.get("submitted") ?? 0} waiting for verification. The oldest is first.
      </PageHead>
      <Tabs
        label="Status"
        current={tab}
        tabs={TABS.map((t) => ({
          ...t,
          n: t.id === "all" ? (statuses?.length ?? 0) : (totals.get(t.id) ?? 0),
          href: href({ tab: t.id }),
        }))}
      />
      <SearchForm q={term} placeholder="Business, person, phone or reference" hidden={{ tab }}>
        <select name="craft" defaultValue={craft} aria-label="What they do">
          <option value="">Everything they do</option>
          {CRAFT_VALUES.map((c) => (
            <option key={c} value={c}>
              {CRAFT_NAME[c]}
            </option>
          ))}
        </select>
      </SearchForm>
      {(data ?? []).length === 0 ? (
        <Empty>{term || craft ? "Nothing matches." : "Nothing here."}</Empty>
      ) : (
        <ul className="pt-rows">
          {(data ?? []).map((r) => (
            <li key={r.id}>
              <Link href={localizedPath(locale, `/admin/applications/${r.id}`)}>
                <span className="pt-main-text">
                  <b>{r.business_name}</b>
                  <span>
                    {r.contact_name} · {r.contact_phone} · {r.crafts.map((c) => CRAFT_NAME[c] ?? c).join(", ")}
                  </span>
                  <span>
                    {applicationRef(r.id)} · sent {istDate(r.submitted_at)}
                    {r.revision_count > 1 ? ` · ${r.revision_count} times` : ""}
                  </span>
                </span>
                <StatusChip map={APPLICATION_STATUS} status={r.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} pages={Math.ceil((count ?? 0) / PER_PAGE)} href={(n) => href({ page: String(n) })} />
    </>
  );
}
