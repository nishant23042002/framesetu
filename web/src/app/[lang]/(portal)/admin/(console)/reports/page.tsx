import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Empty, PageHead, StatusChip, Tabs } from "@/components/admin/ui";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { publicImage } from "@/lib/admin/creator-facts";
import { REPORT_STATUS, one } from "@/lib/admin/labels";
import { requireAnyRole } from "@/lib/auth/guards";
import { istDate, istDateTime } from "@/lib/dates";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { reportAction } from "./actions";

export const metadata: Metadata = { title: "Reports", robots: { index: false, follow: false } };

const TABS = [
  { id: "open", label: "Open", statuses: ["open", "reviewing"] as const },
  { id: "actioned", label: "Action taken", statuses: ["actioned"] as const },
  { id: "dismissed", label: "Dismissed", statuses: ["dismissed"] as const },
];

export default function ReportsPage({ searchParams }: PageProps<"/[lang]/admin/reports">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/[lang]/admin/reports">["searchParams"] }) {
  const locale = await getLocale();
  const user = await requireAnyRole(["admin", "moderator"], localizedPath(locale, "/admin/reports"), locale);
  const isAdmin = user.roles.includes("admin");
  const q = await searchParams;
  const tab = TABS.find((t) => t.id === one(q.tab)) ?? TABS[0]!;
  const db = createAdminSupabase();
  const { data: reports } = await db
    .from("reports")
    .select("id, target_type, target_id, reason, details, reporter_contact, status, due_at, created_at")
    .in("status", [...tab.statuses])
    .order("due_at", { ascending: tab.id === "open" })
    .limit(50);
  const itemIds = (reports ?? []).filter((r) => r.target_type === "item").map((r) => r.target_id);
  const { data: items } = itemIds.length ? await db.from("portfolio_items").select("id, creator_id, variants, alt_text").in("id", itemIds) : { data: [] };
  const creatorIds = [
    ...new Set([...(reports ?? []).filter((r) => r.target_type === "creator").map((r) => r.target_id), ...(items ?? []).map((i) => i.creator_id)]),
  ];
  const { data: creators } = creatorIds.length ? await db.from("creators").select("id, business_name, slug, status").in("id", creatorIds) : { data: [] };
  const byId = new Map((creators ?? []).map((c) => [c.id, c]));

  return (
    <>
      <PageHead title="Reports">Complaints about a page or a photo. Do what is needed on the creator or photo screen, then close the report here.</PageHead>
      <Tabs label="Reports" current={tab.id} tabs={TABS.map((t) => ({ id: t.id, label: t.label, href: `${localizedPath(locale, "/admin/reports")}?tab=${t.id}` }))} />
      {(reports ?? []).length === 0 ? <Empty>{tab.id === "open" ? "No open reports." : "Nothing here."}</Empty> : null}
      {(reports ?? []).map((r) => {
        const item = items?.find((i) => i.id === r.target_id);
        const creatorId = r.target_type === "creator" ? r.target_id : item?.creator_id;
        const thumb = (item?.variants as Record<string, string> | null)?.thumb;
        const creator = creatorId ? byId.get(creatorId) : undefined;
        return (
          <section key={r.id} className="pt-card" aria-label={r.reason}>
            <div className="pt-head">
              <h2>{r.reason}</h2>
              <StatusChip map={REPORT_STATUS} status={r.status} />
            </div>
            <p className="pt-muted">
              About {r.target_type === "item" ? "a photo" : "the page"} of {creator?.business_name ?? "a removed creator"} · received{" "}
              {istDateTime(r.created_at)} · answer by {istDate(r.due_at)}
            </p>
            {thumb ? (
              <ul className="pt-strip">
                <li>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={publicImage(thumb)} alt={item?.alt_text ?? "The reported photo"} />
                </li>
              </ul>
            ) : null}
            {r.details ? <p>{r.details}</p> : null}
            {r.reporter_contact ? <p className="pt-muted">From: {r.reporter_contact}</p> : null}
            <div className="pt-row">
              {creator?.status === "approved" ? (
                // The public page sends any area in the address on to the right one.
                <Link className="pt-link" href={localizedPath(locale, `/creators/raigad/${creator.slug}`)} target="_blank" rel="noopener">
                  View the public page
                </Link>
              ) : null}
              {creatorId && isAdmin ? (
                <Link className="pt-link" href={localizedPath(locale, `/admin/creators/${creatorId}`)}>
                  Open the creator
                </Link>
              ) : null}
              {item ? (
                <Link className="pt-link" href={localizedPath(locale, "/admin/photos?tab=approved")}>
                  Open photos
                </Link>
              ) : null}
            </div>
            <ActionForm action={reportAction} label={`Handle the report: ${r.reason}`}>
              <input type="hidden" name="id" value={r.id} />
              <div className="pt-row">
                {tab.id === "open" ? (
                  <>
                    {r.status === "open" ? (
                      <button type="submit" name="decision" value="review" className="pt-btn pt-btn-quiet">
                        I am looking at it
                      </button>
                    ) : null}
                    <button type="submit" name="decision" value="actioned" className="pt-btn">
                      Action taken
                    </button>
                    <button type="submit" name="decision" value="dismiss" className="pt-btn pt-btn-quiet">
                      Dismiss
                    </button>
                  </>
                ) : (
                  <button type="submit" name="decision" value="reopen" className="pt-btn pt-btn-quiet">
                    Open it again
                  </button>
                )}
              </div>
            </ActionForm>
          </section>
        );
      })}
    </>
  );
}
