import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Empty, PageHead, StatusChip, Tabs } from "@/components/admin/ui";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { publicImage } from "@/lib/admin/creator-facts";
import { PHOTO_STATUS, one } from "@/lib/admin/labels";
import { requireAnyRole } from "@/lib/auth/guards";
import { istDate } from "@/lib/dates";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { logoAction, photosAction } from "./actions";

export const metadata: Metadata = { title: "Photos to check", robots: { index: false, follow: false } };

const REASONS = ["Not clear enough", "Not your own work", "People did not agree to be shown", "Not suitable", "Duplicate", "Other"];
const TABS = ["pending", "approved", "rejected"] as const;

export default function PhotosQueue({ searchParams }: PageProps<"/[lang]/admin/photos">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/[lang]/admin/photos">["searchParams"] }) {
  const locale = await getLocale();
  const user = await requireAnyRole(["admin", "moderator"], localizedPath(locale, "/admin/photos"), locale);
  const isAdmin = user.roles.includes("admin");
  const q = await searchParams;
  const asked = one(q.tab);
  const logos = asked === "logos" && isAdmin;
  const tab = TABS.find((t) => t === asked) ?? "pending";

  const supabase = await createServerSupabase();
  const head = { count: "exact", head: true } as const;
  const [counts, logoRows] = await Promise.all([
    Promise.all(TABS.map((t) => supabase.from("portfolio_items").select("id", head).eq("moderation_status", t))),
    isAdmin
      ? createAdminSupabase()
          .from("creators")
          .select("id, business_name, logo_path, updated_at")
          .not("logo_path", "is", null)
          .is("logo_reviewed_at", null)
          .eq("is_demo", false)
          .order("updated_at")
          .limit(40)
      : null,
  ]);
  const { data: items } = logos
    ? { data: [] }
    : await supabase
        .from("portfolio_items")
        .select("id, creator_id, alt_text, variants, reject_reason, moderation_status, created_at, kind, video_url, video_provider")
        .eq("moderation_status", tab)
        .order("created_at", { ascending: tab === "pending" })
        .limit(40);
  const ids = [...new Set((items ?? []).map((i) => i.creator_id))];
  const { data: creators } = ids.length ? await supabase.from("creators").select("id, business_name").in("id", ids) : { data: [] };
  const name = new Map((creators ?? []).map((c) => [c.id, c.business_name]));
  const href = (t: string) => `${localizedPath(locale, "/admin/photos")}?tab=${t}`;

  return (
    <>
      <PageHead title="Photos to check">Look for photos that are not the creator&apos;s own, show people who may not have agreed, or are not suitable.</PageHead>
      <Tabs
        label="Photos and logos"
        current={logos ? "logos" : tab}
        tabs={[
          ...TABS.map((t, i) => ({ id: t, label: PHOTO_STATUS[t]!.label, n: counts[i]?.count ?? 0, href: href(t) })),
          ...(isAdmin ? [{ id: "logos", label: "Logos", n: logoRows?.data?.length ?? 0, href: href("logos") }] : []),
        ]}
      />

      {logos ? (
        (logoRows?.data ?? []).length === 0 ? (
          <Empty>No logos are waiting.</Empty>
        ) : (
          <ActionForm action={logoAction} label="Business logos">
            <ul className="pt-thumbs">
              {(logoRows?.data ?? []).map((c) => (
                <li key={c.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={publicImage(c.logo_path!)} alt={`Logo of ${c.business_name}`} loading="lazy" data-fit="contain" />
                  <b>{c.business_name}</b>
                  <label className="pt-field">
                    <span>Reason, if rejecting</span>
                    <input name={`reason_${c.id}`} maxLength={200} />
                  </label>
                  <div className="pt-row">
                    <button type="submit" className="pt-btn" name="approve_logo" value={c.id}>
                      Approve
                    </button>
                    <button type="submit" className="pt-btn pt-btn-quiet" name="reject_logo" value={c.id}>
                      Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </ActionForm>
        )
      ) : (items ?? []).length === 0 ? (
        <Empty>{tab === "pending" ? "Nothing is waiting." : "Nothing here."}</Empty>
      ) : (
        <ActionForm action={photosAction} className="pt-form" label="Photos">
          <div className="pt-inline">
            {tab !== "approved" ? (
              <button type="submit" className="pt-btn pt-btn-quiet" name="bulk" value="approve">
                Approve ticked
              </button>
            ) : null}
            {tab !== "rejected" ? (
              <>
                <select name="bulk_reason" aria-label="Reason for rejecting the ticked photos" defaultValue="">
                  <option value="">Reason for the ticked ones</option>
                  {REASONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
                <button type="submit" className="pt-btn pt-btn-quiet" name="bulk" value="reject">
                  Reject ticked
                </button>
              </>
            ) : null}
          </div>
          <ul className="pt-thumbs">
            {(items ?? []).map((i) => {
              const v = i.variants as Record<string, string> | null;
              const src = v?.medium ?? v?.thumb;
              const who = name.get(i.creator_id) ?? "Creator";
              return (
                <li key={i.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {src ? <img src={publicImage(src)} alt={i.alt_text ?? ""} loading="lazy" /> : <span className="pt-nothumb" />}
                  {i.kind === "video" && i.video_url ? (
                    <a className="pt-btn pt-btn-quiet" href={i.video_url} target="_blank" rel="noopener noreferrer">
                      Video link: watch on {i.video_provider === "youtube" ? "YouTube" : i.video_provider === "vimeo" ? "Vimeo" : "Instagram"}
                    </a>
                  ) : null}
                  <label className="pt-check">
                    <input type="checkbox" name="ids" value={i.id} />
                    <span>
                      <b>{who}</b>
                      <small>
                        {i.alt_text ?? "No description"} · {istDate(i.created_at)}
                      </small>
                    </span>
                  </label>
                  {i.moderation_status !== "pending" ? (
                    <div className="pt-row">
                      <StatusChip map={PHOTO_STATUS} status={i.moderation_status} />
                      {i.reject_reason ? <small>{i.reject_reason}</small> : null}
                    </div>
                  ) : null}
                  {tab !== "rejected" ? (
                    <select name={`reason_${i.id}`} aria-label={`Reason, if rejecting the photo of ${who}`} defaultValue="" className="pt-select">
                      <option value="">Reason, if rejecting</option>
                      {REASONS.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  ) : null}
                  <div className="pt-row">
                    {tab !== "approved" ? (
                      <button type="submit" className="pt-btn" name="approve" value={i.id}>
                        Approve
                      </button>
                    ) : null}
                    {tab !== "rejected" ? (
                      <button type="submit" className="pt-btn pt-btn-quiet" name="reject" value={i.id}>
                        Reject
                      </button>
                    ) : null}
                    {isAdmin && tab !== "pending" ? (
                      <button
                        type="submit"
                        className="pt-btn pt-btn-danger"
                        name="delete"
                        value={i.id}
                        data-confirm="Delete this photo and its files? This cannot be undone."
                        data-danger=""
                        data-confirm-label="Delete"
                      >
                        Delete
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </ActionForm>
      )}
    </>
  );
}
