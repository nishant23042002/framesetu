import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, Empty, PageHead } from "@/components/admin/ui";
import { env, isProduction } from "@/config/env";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { adminCounts } from "@/lib/admin/overview";
import { dayPartInIndia, firstNameOf } from "@/lib/auth/person";
import { requireStaff } from "@/lib/auth/guards";
import { effectiveBillingProvider } from "@/lib/billing/state";
import { istDate, istDateTime, startOfMonthIst } from "@/lib/dates";
import { formatMoney } from "@/lib/money/format";
import { currentSmsProvider } from "@/lib/otp/channels";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Team console" };

export default function Dashboard() {
  return (
    <div className="pt-page">
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </div>
  );
}

const GREETING = { morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening", hello: "Hello" } as const;

async function Body() {
  const locale = await getLocale();
  const to = (path: string) => localizedPath(locale, path);
  const user = await requireStaff("/admin", locale);
  const isAdmin = user.roles.includes("admin");
  const moderates = isAdmin || user.roles.includes("moderator");
  const db = createAdminSupabase();
  const counts = await adminCounts(user.roles);
  const now = new Date().toISOString();

  const money = isAdmin
    ? await Promise.all([
        db.from("creator_subscriptions").select("creator_id").lte("starts_at", now).gt("ends_at", now),
        db.from("creators").select("id, status, paused_at").eq("is_demo", false),
        db.from("subscription_payments").select("amount_minor").eq("status", "paid").in("provider", ["razorpay", "manual"]).gte("paid_at", startOfMonthIst()),
        db.from("creators").select("id", { count: "exact", head: true }).eq("is_demo", true),
      ])
    : null;
  const active = new Set((money?.[0].data ?? []).map((r) => r.creator_id));
  const realCreators = money?.[1].data ?? [];
  const activeReal = realCreators.filter((c) => active.has(c.id)).length;
  const live = realCreators.filter((c) => c.status === "approved" && !c.paused_at && active.has(c.id)).length;
  const revenue = (money?.[2].data ?? []).reduce((n, p) => n + Number(p.amount_minor), 0);
  const demo = money?.[3].count ?? 0;

  const kpis: { n: string | number; label: string; href: string; hot?: boolean }[] = [];
  if (isAdmin) {
    kpis.push({ n: counts.applications, label: "Applications pending", href: "/admin/applications?tab=submitted", hot: counts.applications > 0 });
    kpis.push({ n: counts.changes, label: "Changes requested (waiting for the creator)", href: "/admin/applications?tab=changes_requested" });
    kpis.push({ n: counts.pages, label: "Pages awaiting approval", href: "/admin/pages", hot: counts.pages > 0 });
  }
  if (moderates) {
    kpis.push({ n: counts.photos + counts.logos, label: "Photos and logos to check", href: "/admin/photos", hot: counts.photos + counts.logos > 0 });
    kpis.push({ n: counts.reports, label: "Open reports", href: "/admin/reports", hot: counts.reports > 0 });
  }
  if (isAdmin) {
    kpis.push({ n: live, label: "Live real creators", href: "/admin/creators?status=approved" });
    kpis.push({ n: activeReal, label: "Active subscriptions", href: "/admin/subscriptions" });
    kpis.push({ n: formatMoney(revenue), label: "Received this month (INR)", href: "/admin/subscriptions" });
  }

  const sms = currentSmsProvider();
  const pay = effectiveBillingProvider(isProduction, env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET);
  const health: { label: string; tone?: "warn" | "bad" }[] = [
    { label: `Environment: ${env.APP_ENV}`, tone: env.APP_ENV === "production" ? undefined : "warn" },
    {
      label: sms === "none" ? "Text messages off: sign-in is by email" : `Text messages: ${sms}`,
      tone: sms === "none" ? "warn" : undefined,
    },
    {
      label: pay === "razorpay" ? "Online payments: Razorpay keys set" : pay === "test" ? "Online payments: test mode" : "Online payments: not set up",
      tone: pay === "razorpay" ? undefined : "warn",
    },
    { label: demo === 0 ? "No demo data" : `${demo} demo creators in the database`, tone: demo === 0 ? undefined : env.APP_ENV === "production" ? "bad" : "warn" },
  ];

  // The oldest things waiting for a person.
  const attention: { key: string; title: string; detail: string; href: string }[] = [];
  if (isAdmin) {
    const [apps, pages] = await Promise.all([
      db.from("creator_applications").select("id, business_name, submitted_at").eq("status", "submitted").order("submitted_at").limit(5),
      db.from("creators").select("id, business_name, updated_at").eq("status", "pending").order("updated_at").limit(5),
    ]);
    for (const a of apps.data ?? []) attention.push({ key: a.id, title: a.business_name, detail: `Application, sent ${istDate(a.submitted_at)}`, href: `/admin/applications/${a.id}` });
    for (const p of pages.data ?? []) attention.push({ key: p.id, title: p.business_name, detail: `Page waiting since ${istDate(p.updated_at)}`, href: "/admin/pages" });
  }
  if (moderates) {
    const reports = await db.from("reports").select("id, reason, due_at").in("status", ["open", "reviewing"]).order("due_at").limit(5);
    for (const r of reports.data ?? []) attention.push({ key: r.id, title: r.reason, detail: `Report, answer by ${istDate(r.due_at)}`, href: "/admin/reports" });
  }

  const { data: recent } = isAdmin
    ? await db.from("audit_log").select("id, actor_id, action, target_type, at").order("at", { ascending: false }).limit(8)
    : { data: [] };
  const actorIds = [...new Set((recent ?? []).map((r) => r.actor_id).filter((x): x is string => !!x))];
  const { data: people } = actorIds.length ? await db.from("profiles").select("id, full_name").in("id", actorIds) : { data: [] };
  const nameOf = new Map((people ?? []).map((p) => [p.id, p.full_name ?? "Someone"]));

  return (
    <>
      <PageHead eyebrow="Team console" title={`${GREETING[dayPartInIndia(new Date())]}${user.fullName ? `, ${firstNameOf(user.fullName)}` : ""}`}>
        Everything that needs a person to look at it is here.
      </PageHead>

      <div className="pt-kpis">
        {kpis.map((k) => (
          <Link key={k.label} href={to(k.href)} data-hot={k.hot ? "" : undefined}>
            <b>{k.n}</b>
            <span>{k.label}</span>
          </Link>
        ))}
      </div>

      {isAdmin ? (
        <ul className="pt-health" aria-label="System and environment">
          {health.map((h) => (
            <li key={h.label} data-tone={h.tone}>
              <i aria-hidden="true" />
              {h.label}
            </li>
          ))}
        </ul>
      ) : null}

      <Card title="Needs attention">
        {attention.length === 0 ? (
          <Empty>Nothing is waiting.</Empty>
        ) : (
          <ul className="pt-rows">
            {attention.slice(0, 8).map((a) => (
              <li key={a.key}>
                <Link href={to(a.href)}>
                  <span className="pt-main-text">
                    <b>{a.title}</b>
                    <span>{a.detail}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {isAdmin ? (
        <Card title="Recent activity" lead="The last things the system recorded. Nobody can edit the log.">
          {(recent ?? []).length === 0 ? (
            <p className="pt-muted">Nothing yet.</p>
          ) : (
            <ul className="pt-log">
              {(recent ?? []).map((r) => (
                <li key={r.id}>
                  <b>{r.action}</b>
                  <span>{r.actor_id ? (nameOf.get(r.actor_id) ?? "Someone") : "System"}</span>
                  <time dateTime={r.at}>{istDateTime(r.at)}</time>
                </li>
              ))}
            </ul>
          )}
          <Link className="pt-link" href={to("/admin/audit")}>
            Open the full log
          </Link>
        </Card>
      ) : null}
    </>
  );
}
