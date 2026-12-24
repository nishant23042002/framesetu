import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getLocale } from "@/i18n/messages";
import { localizedPath } from "@/i18n/config";
import { requireRole } from "@/lib/auth/guards";
import { createAdminSupabase } from "@/lib/supabase/admin";
import "@/styles/studio.css";

export const metadata: Metadata = {
  title: "Creator applications",
  robots: { index: false, follow: false },
};

const LABEL: Record<string, string> = {
  submitted: "Waiting for review",
  changes_requested: "Waiting for the creator",
  approved: "Approved",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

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
  const done = Array.isArray(q.done) ? q.done[0] : q.done;
  const { data } = await createAdminSupabase()
    .from("creator_applications")
    .select("id, status, business_name, contact_name, crafts, submitted_at")
    .order("submitted_at", { ascending: false })
    .limit(100);
  const rows = data ?? [];
  const waiting = rows.filter((r) => r.status === "submitted").length;

  return (
    <>
      <header>
        <p className="type-eyebrow">Admin</p>
        <h1 className="type-h2">Creator applications</h1>
        <p className="cs-join-lead">{waiting} waiting for review.</p>
        {done ? <p className="cs-note" role="status">Saved: {LABEL[done] ?? done}.</p> : null}
      </header>
      {rows.length === 0 ? (
        <p className="cs-empty">No applications yet.</p>
      ) : (
        <ul className="cs-apps">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={localizedPath(locale, `/admin/applications/${r.id}`)} data-s={r.status}>
                <b>{r.business_name}</b>
                <span>{r.contact_name} · {r.crafts.join(", ")}</span>
                <small>{new Date(r.submitted_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</small>
                <em>{LABEL[r.status] ?? r.status}</em>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
