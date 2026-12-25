import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, Chip, PageHead } from "@/components/admin/ui";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { isUuid } from "@/lib/admin/guard";
import { ROLE_LABEL } from "@/lib/admin/labels";
import { requireRole } from "@/lib/auth/guards";
import { istDate, istDateTime } from "@/lib/dates";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { renameUserAction, setRolesAction } from "../actions";

export const metadata: Metadata = { title: "Person", robots: { index: false, follow: false } };

const TEAM = [
  ["admin", "Everything in this console."],
  ["moderator", "Photos and reports."],
  ["verifier", "Verification checks."],
] as const;

export default function UserPage({ params }: PageProps<"/[lang]/admin/users/[id]">) {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

async function Detail({ params }: { params: PageProps<"/[lang]/admin/users/[id]">["params"] }) {
  const locale = await getLocale();
  const { id } = await params;
  const me = await requireRole("admin", localizedPath(locale, `/admin/users/${id}`), locale);
  if (!isUuid(id)) notFound();
  const db = createAdminSupabase();
  const { data: p } = await db.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!p) notFound();
  const [{ data: roles }, { data: creator }, { data: application }, { data: history }] = await Promise.all([
    db.from("user_roles").select("role").eq("user_id", id),
    db.from("creators").select("id, business_name").eq("user_id", id).maybeSingle(),
    db.from("creator_applications").select("id, business_name").eq("user_id", id).order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("audit_log").select("id, actor_id, action, target_type, at").or(`actor_id.eq.${id},target_id.eq.${id}`).order("at", { ascending: false }).limit(30),
  ]);
  const mine = new Set((roles ?? []).map((r) => r.role as string));

  return (
    <>
      <Link className="pt-link" href={localizedPath(locale, "/admin/users")}>
        All users
      </Link>
      <PageHead eyebrow={id === me.id ? "You" : "Person"} title={p.full_name ?? "No name yet"}>
        Joined {istDate(p.created_at)}
      </PageHead>
      <div className="pt-row">
        {[...mine].map((r) => (
          <Chip key={r} tone={r === "customer" || r === "creator" ? "off" : "ok"}>
            {ROLE_LABEL[r] ?? r}
          </Chip>
        ))}
        {p.is_demo ? <Chip tone="info">Demo</Chip> : null}
      </div>

      <Card title="Contact">
        <dl className="pt-facts">
          <div>
            <dt>Email</dt>
            <dd>{p.email ? `${p.email} · ${p.email_verified_at ? `verified ${istDate(p.email_verified_at)}` : "not verified"}` : "None"}</dd>
          </div>
          <div>
            <dt>Mobile (sign-in)</dt>
            <dd>{p.phone_e164 ? `${p.phone_e164} · ${p.phone_verified_at ? `verified ${istDate(p.phone_verified_at)}` : "not verified"}` : "None"}</dd>
          </div>
          <div>
            <dt>Mobile (typed, not verified)</dt>
            <dd>{p.contact_phone_e164 ?? "None"}</dd>
          </div>
          <div>
            <dt>Language</dt>
            <dd>{p.locale}</dd>
          </div>
        </dl>
        <div className="pt-row">
          {creator ? (
            <Link className="pt-link" href={localizedPath(locale, `/admin/creators/${creator.id}`)}>
              Creator page: {creator.business_name}
            </Link>
          ) : null}
          {application ? (
            <Link className="pt-link" href={localizedPath(locale, `/admin/applications/${application.id}`)}>
              Application: {application.business_name}
            </Link>
          ) : null}
        </div>
        <ActionForm action={renameUserAction} className="pt-form" label="Display name">
          <input type="hidden" name="id" value={p.id} />
          <label className="pt-field">
            <span>Display name</span>
            <input name="full_name" defaultValue={p.full_name ?? ""} maxLength={80} />
          </label>
          <div className="pt-row">
            <button type="submit" className="pt-btn pt-btn-quiet">
              Save name
            </button>
          </div>
        </ActionForm>
      </Card>

      <Card title="Team roles" lead="Customer and creator follow from what the person does. These three are given by an admin.">
        <ActionForm action={setRolesAction} className="pt-form" label="Team roles">
          <input type="hidden" name="id" value={p.id} />
          <div>
            {TEAM.map(([role, hint]) => (
              <label key={role} className="pt-check">
                <input type="checkbox" name="role" value={role} defaultChecked={mine.has(role)} />
                <span>
                  <b>{ROLE_LABEL[role]}</b>
                  <small>{hint}</small>
                </span>
              </label>
            ))}
          </div>
          <div className="pt-row">
            <button
              type="submit"
              className="pt-btn"
              data-confirm={id === me.id ? "These are your own roles. Removing one takes away your access at once." : "Save these roles?"}
              data-confirm-label="Save roles"
            >
              Save roles
            </button>
          </div>
        </ActionForm>
      </Card>

      <Card title="History" lead="What this person did, and what was done to their records.">
        {(history ?? []).length === 0 ? (
          <p className="pt-muted">Nothing recorded.</p>
        ) : (
          <ul className="pt-log">
            {(history ?? []).map((h) => (
              <li key={h.id}>
                <b>{h.action}</b>
                <span>{h.actor_id === id ? "by them" : "about them"}</span>
                <time dateTime={h.at}>{istDateTime(h.at)}</time>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
