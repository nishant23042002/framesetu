import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Empty, PageHead, Pager } from "@/components/admin/ui";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { one, searchTerm } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import { istDateTime } from "@/lib/dates";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Audit log", robots: { index: false, follow: false } };

const PER_PAGE = 40;
const TARGETS = [
  "creators",
  "creator_application",
  "creator_applications",
  "portfolio_items",
  "user_roles",
  "user",
  "app_settings",
  "categories",
  "services",
  "styles",
  "occasions",
  "locations",
  "budget_bands",
  "consent_texts",
  "reports",
  "verification_requests",
  "verification_checks",
  "creator",
];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function AuditPage({ searchParams }: PageProps<"/[lang]/admin/audit">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const show = (v: unknown) => (v === null || v === undefined ? "nothing" : typeof v === "object" ? JSON.stringify(v) : String(v));

/** Only what changed, one line each. */
function Changes({ before, after }: { before: unknown; after: unknown }) {
  const a = (before ?? {}) as Record<string, unknown>;
  const b = (after ?? {}) as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => k !== "updated_at" && JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  if (keys.length === 0) return <p className="pt-muted">No values were recorded.</p>;
  return (
    <div className="pt-diff">
      {keys.map((k) => (
        <div key={k}>
          <b>{k}</b>: {k in a ? <del>{show(a[k])}</del> : null}
          {k in a && k in b ? " → " : null}
          {k in b ? <ins>{show(b[k])}</ins> : null}
        </div>
      ))}
    </div>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/[lang]/admin/audit">["searchParams"] }) {
  const locale = await getLocale();
  await requireRole("admin", localizedPath(locale, "/admin/audit"), locale);
  const q = await searchParams;
  const action = searchTerm(q.action);
  const target = TARGETS.includes(one(q.target)) ? one(q.target) : "";
  const person = searchTerm(q.person);
  const from = DATE.test(one(q.from)) ? one(q.from) : "";
  const to = DATE.test(one(q.to)) ? one(q.to) : "";
  const page = Math.max(1, Number.parseInt(one(q.page), 10) || 1);
  const db = await createServerSupabase();

  let rows = db.from("audit_log").select("id, actor_id, action, target_type, target_id, before, after, at", { count: "exact" });
  if (action) rows = rows.ilike("action", `%${action}%`);
  if (target) rows = rows.eq("target_type", target);
  // Days are Indian days.
  if (from) rows = rows.gte("at", `${from}T00:00:00+05:30`);
  if (to) rows = rows.lte("at", `${to}T23:59:59+05:30`);
  if (person) {
    const { data: found } = await db.from("profiles").select("id").or(`full_name.ilike.%${person}%,email.ilike.%${person}%`).limit(50);
    rows = rows.in("actor_id", (found ?? []).map((p) => p.id));
  }
  const { data, count } = await rows.order("at", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const actorIds = [...new Set((data ?? []).map((r) => r.actor_id).filter((x): x is string => !!x))];
  const { data: people } = actorIds.length ? await db.from("profiles").select("id, full_name, email").in("id", actorIds) : { data: [] };
  const nameOf = new Map((people ?? []).map((p) => [p.id, p.full_name ?? p.email ?? "Someone"]));

  const href = (next: number) => {
    const params = new URLSearchParams(
      Object.entries({ action, target, person, from, to, page: String(next) }).filter(([, v]) => v),
    );
    return `${localizedPath(locale, "/admin/audit")}?${params}`;
  };

  return (
    <>
      <PageHead title="Audit log">Who did what, and when (Indian time). Entries cannot be changed or removed.</PageHead>
      <Card>
        <form className="pt-form" role="search">
          <div className="pt-grid2">
            <label className="pt-field">
              <span>Action contains</span>
              <input name="action" defaultValue={action} placeholder="approved" />
            </label>
            <label className="pt-field">
              <span>Done by (name or email)</span>
              <input name="person" defaultValue={person} />
            </label>
            <label className="pt-field">
              <span>On</span>
              <select name="target" defaultValue={target}>
                <option value="">Anything</option>
                {TARGETS.map((t) => (
                  <option key={t} value={t}>
                    {t.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <div className="pt-grid2">
              <label className="pt-field">
                <span>From</span>
                <input type="date" name="from" defaultValue={from} />
              </label>
              <label className="pt-field">
                <span>To</span>
                <input type="date" name="to" defaultValue={to} />
              </label>
            </div>
          </div>
          <div className="pt-row">
            <button type="submit" className="pt-btn pt-btn-quiet">
              Filter
            </button>
            <span className="pt-muted">{count ?? 0} entries</span>
          </div>
        </form>
      </Card>
      {(data ?? []).length === 0 ? <Empty>Nothing matches.</Empty> : null}
      <ul className="pt-rows">
        {(data ?? []).map((r) => (
          <li key={r.id} className="pt-rowitem">
            <details className="pt-more pt-wide">
              <summary>
                <span className="pt-main-text">
                  <b>{r.action}</b>
                  <span>
                    {r.actor_id ? (nameOf.get(r.actor_id) ?? "Someone") : "System"} · {istDateTime(r.at)}
                  </span>
                </span>
              </summary>
              <p className="pt-muted">
                {r.target_type?.replaceAll("_", " ")} {r.target_id}
              </p>
              <Changes before={r.before} after={r.after} />
            </details>
          </li>
        ))}
      </ul>
      <Pager page={page} pages={Math.ceil((count ?? 0) / PER_PAGE)} href={href} />
    </>
  );
}
