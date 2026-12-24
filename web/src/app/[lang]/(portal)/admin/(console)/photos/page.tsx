import type { Metadata } from "next";
import { Suspense } from "react";
import { env } from "@/config/env";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireAnyRole } from "@/lib/auth/guards";
import { createServerSupabase } from "@/lib/supabase/server";
import { decidePhotoAction } from "./actions";
import "@/styles/studio.css";

export const metadata: Metadata = { title: "Photos to check", robots: { index: false, follow: false } };

const REASONS = ["Not clear enough", "Not your own work", "People did not agree to be shown", "Not suitable", "Duplicate", "Other"];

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
  await requireAnyRole(["admin", "moderator"], localizedPath(locale, "/admin/photos"), locale);
  const q = await searchParams;
  const done = Array.isArray(q.done) ? q.done[0] : q.done;
  const error = Array.isArray(q.error) ? q.error[0] : q.error;

  const supabase = await createServerSupabase();
  const { data: items } = await supabase
    .from("portfolio_items")
    .select("id, creator_id, alt_text, variants, width, height, created_at")
    .eq("moderation_status", "pending")
    .order("created_at", { ascending: true })
    .limit(40);
  const ids = [...new Set((items ?? []).map((i) => i.creator_id))];
  const { data: creators } = ids.length ? await supabase.from("creators").select("id, business_name").in("id", ids) : { data: [] };
  const name = new Map((creators ?? []).map((c) => [c.id, c.business_name]));
  const base = `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio-public/`;

  return (
    <>
      <header>
        <p className="type-eyebrow">Admin</p>
        <h1 className="type-h2">Photos to check</h1>
        <p className="cs-join-lead">{items?.length ?? 0} waiting. Look for photos that are not the creator&apos;s own, show people who may not have agreed, or are not suitable.</p>
        {done ? <p className="cs-saved" role="status">Done: {done}.</p> : null}
        {error ? <p className="cs-error" role="alert">{error === "alt" ? "The photo needs a description before it can be approved." : error === "reason" ? "Choose a reason to reject." : "That did not work."}</p> : null}
      </header>
      {(items ?? []).length === 0 ? <p className="cs-empty">Nothing is waiting.</p> : null}
      <ul className="cs-photos-grid cs-mod">
        {(items ?? []).map((i) => {
          const v = i.variants as Record<string, string> | null;
          const src = v?.medium ?? v?.thumb;
          return (
            <li key={i.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {src ? <img src={base + src} alt={i.alt_text ?? ""} loading="lazy" /> : <span className="cs-nothumb" />}
              <b>{name.get(i.creator_id) ?? "Creator"}</b>
              <small>{i.alt_text}</small>
              <form action={decidePhotoAction} className="cs-decide">
                <input type="hidden" name="id" value={i.id} />
                <input type="hidden" name="lang" value={locale} />
                <select name="reason" aria-label="Reason, if rejecting" defaultValue="">
                  <option value="">Reason, if rejecting</option>
                  {REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
                <div className="cs-row">
                  <button type="submit" name="decision" value="approve" className="cs-go">Approve</button>
                  <button type="submit" name="decision" value="reject" className="cs-go cs-go-ghost">Reject</button>
                </div>
              </form>
            </li>
          );
        })}
      </ul>
    </>
  );
}
