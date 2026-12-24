import type { Metadata } from "next";
import { Suspense } from "react";
import { groupAreas } from "@/config/creator-studio";
import { env } from "@/config/env";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import type { PublicDetails } from "@/lib/creators/profile-rows";
import { createServerSupabase } from "@/lib/supabase/server";
import { decidePageAction } from "./actions";
import "@/styles/studio.css";

export const metadata: Metadata = { title: "Pages to approve", robots: { index: false, follow: false } };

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
  const done = Array.isArray(q.done) ? q.done[0] : q.done;
  const error = Array.isArray(q.error) ? q.error[0] : q.error;

  const supabase = await createServerSupabase();
  const { data: creators } = await supabase
    .from("creators")
    .select("id, slug, business_name, tagline, about, public_details, is_demo, updated_at")
    .eq("status", "pending")
    .order("updated_at", { ascending: true });
  const ids = (creators ?? []).map((c) => c.id);
  const { data: items } = ids.length
    ? await supabase.from("portfolio_items").select("creator_id, moderation_status, variants").in("creator_id", ids)
    : { data: [] };
  const base = `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio-public/`;

  return (
    <>
      <header>
        <p className="type-eyebrow">Admin</p>
        <h1 className="type-h2">Pages to approve</h1>
        <p className="cs-join-lead">{creators?.length ?? 0} waiting. Approving puts the page on the website. Photos are approved one by one under Photos to check.</p>
        {done ? <p className="cs-saved" role="status">Done: {done}.</p> : null}
        {error ? <p className="cs-error" role="alert">{error === "note" ? "Write a note for the creator first." : "That did not work. Check the page is still waiting and try again."}</p> : null}
      </header>
      {(creators ?? []).length === 0 ? <p className="cs-empty">Nothing is waiting.</p> : null}
      {(creators ?? []).map((c) => {
        const d = (c.public_details ?? {}) as Partial<PublicDetails>;
        const mine = (items ?? []).filter((i) => i.creator_id === c.id);
        const approved = mine.filter((i) => i.moderation_status === "approved");
        const waiting = mine.filter((i) => i.moderation_status === "pending").length;
        return (
          <section key={c.id} className="cs-panel">
            <h2>{c.business_name}{c.is_demo ? " (placeholder)" : ""}</h2>
            <p className="cs-lead">{c.tagline}</p>
            <dl className="pv-facts cs-review">
              <dt>Based in</dt><dd>{(d.bases ?? []).join(" and ") || "Not given"}</dd>
              <dt>Works in</dt><dd className="pv-areas">{groupAreas(d.areas ?? []).map((l) => <span key={l}>{l}</span>)}</dd>
              <dt>About</dt><dd>{c.about ?? "Nothing written"}</dd>
              <dt>Photos</dt><dd>{approved.length} approved, {waiting} waiting for a check</dd>
            </dl>
            {approved.length > 0 ? (
              <div className="cs-strip">
                {approved.slice(0, 8).map((i, k) => {
                  const t = (i.variants as Record<string, string> | null)?.thumb;
                  // eslint-disable-next-line @next/next/no-img-element
                  return t ? <img key={k} src={base + t} alt="" loading="lazy" /> : null;
                })}
              </div>
            ) : null}
            <form action={decidePageAction} className="cs-decide">
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="lang" value={locale} />
              <label className="cs-f"><span>Note to the creator (needed to send it back)</span><textarea name="note" rows={2} maxLength={500} /></label>
              <div className="cs-row">
                <button type="submit" name="decision" value="approve" className="cs-go">Approve and put it on the website</button>
                <button type="submit" name="decision" value="reject" className="cs-go cs-go-ghost">Send back</button>
              </div>
              <p className="cs-note">A fresh sign-in code is needed to decide.</p>
            </form>
          </section>
        );
      })}
    </>
  );
}
