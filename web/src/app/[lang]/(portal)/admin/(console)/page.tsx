import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireStaff } from "@/lib/auth/guards";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Team console" };

export default function Dashboard() {
  return (
    <Suspense fallback={null}>
      <Body />
    </Suspense>
  );
}

async function Body() {
  const locale = await getLocale();
  const user = await requireStaff("/admin", locale);
  const isAdmin = user.roles.includes("admin");
  const canPhotos = isAdmin || user.roles.includes("moderator");
  const db = createAdminSupabase();
  const head = { count: "exact", head: true } as const;

  const [apps, pages, photos, live, reports] = await Promise.all([
    isAdmin ? db.from("creator_applications").select("id", head).eq("status", "submitted") : null,
    isAdmin ? db.from("creators").select("id", head).eq("status", "pending") : null,
    canPhotos ? db.from("portfolio_items").select("id", head).eq("moderation_status", "pending") : null,
    isAdmin ? db.from("creators").select("id", head).eq("status", "approved").eq("is_demo", false) : null,
    canPhotos ? db.from("reports").select("id", head).eq("status", "open") : null,
  ]);
  const { data: recent } = isAdmin
    ? await db.from("audit_log").select("id, actor_id, action, at").order("at", { ascending: false }).limit(8)
    : { data: [] };
  const actorIds = [...new Set((recent ?? []).map((r) => r.actor_id).filter((x): x is string => !!x))];
  const { data: people } = actorIds.length ? await db.from("profiles").select("id, full_name").in("id", actorIds) : { data: [] };
  const nameOf = new Map((people ?? []).map((p) => [p.id, p.full_name ?? "Someone"]));

  const cards: { label: string; n: number | null; href: string; hint: string }[] = [];
  if (isAdmin) cards.push({ label: "Applications waiting", n: apps?.count ?? 0, href: "/admin/applications", hint: "People who want to join" });
  if (isAdmin) cards.push({ label: "Pages waiting for approval", n: pages?.count ?? 0, href: "/admin/pages", hint: "Creators who sent their page" });
  if (canPhotos) cards.push({ label: "Photos to check", n: photos?.count ?? 0, href: "/admin/photos", hint: "Every photo is checked before customers see it" });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <>
      <header>
        <p className="type-eyebrow">Team console</p>
        <h1 className="type-h2">{greeting}{user.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}</h1>
        <p className="pt-lead">Everything that needs a person to look at it is here.</p>
      </header>

      <div className="pt-cards">
        {cards.map((c) => (
          <Link key={c.href} href={localizedPath(locale, c.href)} data-hot={c.n ? "" : undefined}>
            <b>{c.n}</b>
            <span>{c.label}</span>
            <small>{c.hint}</small>
          </Link>
        ))}
        {isAdmin ? (
          <div>
            <b>{live?.count ?? 0}</b>
            <span>Creators live on the website</span>
            <small>Placeholders are not counted</small>
          </div>
        ) : null}
        {canPhotos && (reports?.count ?? 0) > 0 ? (
          <div data-hot="">
            <b>{reports?.count}</b>
            <span>Open reports</span>
            <small>The screen for reports is not built yet</small>
          </div>
        ) : null}
      </div>

      {isAdmin ? (
        <section className="cs-panel">
          <h2>Recent activity</h2>
          <p className="cs-lead">The last things the system recorded. The full log cannot be edited by anyone.</p>
          {(recent ?? []).length === 0 ? <p className="cs-note">Nothing yet.</p> : (
            <ul className="pt-log">
              {(recent ?? []).map((r) => (
                <li key={r.id}>
                  <b>{r.action}</b>
                  <span>{r.actor_id ? nameOf.get(r.actor_id) ?? "Someone" : "System"}</span>
                  <time dateTime={r.at}>{new Date(r.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <p className="cs-note">
        You are signed in as {user.roles.filter((r) => r !== "customer").join(", ")}. A fresh sign-in code is asked for before decisions that change what customers see.
      </p>
    </>
  );
}
