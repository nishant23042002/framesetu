import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Chip, Empty, PageHead, Pager, SearchForm, Tabs } from "@/components/admin/ui";
import { isProduction } from "@/config/env";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { ROLE_LABEL, one, searchTerm } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import { istDate } from "@/lib/dates";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { addTeamMemberAction } from "./actions";

export const metadata: Metadata = { title: "Users and team", robots: { index: false, follow: false } };

const PER_PAGE = 30;
const TABS = [
  { id: "all", label: "Everyone" },
  { id: "team", label: "Team" },
  { id: "creator", label: "Creators" },
];

export default function UsersPage({ searchParams }: PageProps<"/[lang]/admin/users">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/[lang]/admin/users">["searchParams"] }) {
  const locale = await getLocale();
  await requireRole("admin", localizedPath(locale, "/admin/users"), locale);
  const q = await searchParams;
  const tab = TABS.some((t) => t.id === one(q.tab)) ? one(q.tab) : "all";
  const term = searchTerm(q.q);
  const page = Math.max(1, Number.parseInt(one(q.page), 10) || 1);
  const db = createAdminSupabase();

  let rows = db.from("profiles").select("id, full_name, email, phone_e164, contact_phone_e164, is_demo, created_at", { count: "exact" });
  if (tab !== "all") {
    const { data: members } = await db.from("user_roles").select("user_id").in("role", tab === "team" ? ["admin", "moderator", "verifier"] : ["creator"]).limit(500);
    rows = rows.in("id", [...new Set((members ?? []).map((m) => m.user_id))]);
  }
  if (term) {
    const digits = term.replace(/\D/g, "");
    const match = [`full_name.ilike.%${term}%`, `email.ilike.%${term}%`];
    if (digits.length >= 4) match.push(`phone_e164.ilike.%${digits}%`, `contact_phone_e164.ilike.%${digits}%`);
    rows = rows.or(match.join(","));
  }
  const { data, count } = await rows.order("created_at", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  const ids = (data ?? []).map((p) => p.id);
  const { data: roles } = ids.length ? await db.from("user_roles").select("user_id, role").in("user_id", ids) : { data: [] };
  const rolesOf = (id: string) => (roles ?? []).filter((r) => r.user_id === id && r.role !== "customer").map((r) => r.role);
  const base = localizedPath(locale, "/admin/users");
  const href = (next: Record<string, string>) => `${base}?${new URLSearchParams({ tab, ...(term ? { q: term } : {}), ...next })}`;

  return (
    <>
      <PageHead title="Users and team">Everyone with an account. Roles are checked by the database on every request.</PageHead>

      <Card>
        <details className="pt-more">
          <summary>Add a team member</summary>
          <ActionForm action={addTeamMemberAction} className="pt-form" label="Add a team member" resetOnDone>
            <div className="pt-grid2">
              <label className="pt-field">
                <span>Name</span>
                <input name="full_name" maxLength={120} required />
              </label>
              <label className="pt-field">
                <span>Email</span>
                <input name="email" type="email" maxLength={254} required />
              </label>
            </div>
            <div className="pt-inline">
              {(["admin", "moderator", "verifier"] as const).map((r) => (
                <label key={r} className="pt-check">
                  <input type="checkbox" name="role" value={r} />
                  <span>{ROLE_LABEL[r]}</span>
                </label>
              ))}
            </div>
            <div className="pt-row">
              <button type="submit" className="pt-btn" data-confirm="This person will be able to open the team console." data-confirm-label="Add to the team">
                Add to the team
              </button>
            </div>
          </ActionForm>
        </details>
      </Card>

      <Tabs label="Who" current={tab} tabs={TABS.map((t) => ({ ...t, href: href({ tab: t.id }) }))} />
      <SearchForm q={term} placeholder="Name, email or mobile" hidden={{ tab }} />
      {(data ?? []).length === 0 ? (
        <Empty>Nobody matches.</Empty>
      ) : (
        <ul className="pt-rows">
          {(data ?? []).map((p) => (
            <li key={p.id}>
              <Link href={localizedPath(locale, `/admin/users/${p.id}`)}>
                <span className="pt-main-text">
                  <b>{p.full_name ?? "No name yet"}</b>
                  <span>
                    {[p.email, p.phone_e164 ?? p.contact_phone_e164].filter(Boolean).join(" · ") || "No contact"} · joined {istDate(p.created_at)}
                  </span>
                </span>
                <span className="pt-row">
                  {p.is_demo && !isProduction ? <Chip tone="info">Demo</Chip> : null}
                  {rolesOf(p.id).map((r) => (
                    <Chip key={r} tone={r === "creator" ? "off" : "ok"}>
                      {ROLE_LABEL[r] ?? r}
                    </Chip>
                  ))}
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
