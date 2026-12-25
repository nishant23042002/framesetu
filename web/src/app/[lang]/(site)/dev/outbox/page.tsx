import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { env, devToolsOn } from "@/config/env";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { AutoRefresh } from "./AutoRefresh";
import { CopyButton } from "./CopyButton";

export const metadata: Metadata = {
  title: "Developer code inbox",
  robots: { index: false, follow: false },
};

/**
 * Developer-only: the sign-in codes that the DevOutbox delivery wrote instead of sending a text
 * message. Returns 404 in production, before it touches the database. The table refuses writes in
 * production too, and the page is disallowed in robots.txt.
 */
export default function OutboxPage() {
  // This page has no real content in production: notFound() runs before any data is read.
  if (!devToolsOn) notFound();

  return (
    <div className="wrap py-12 sm:py-16">
      <p className="type-eyebrow">Developer only</p>
      <h1 className="mt-3 type-h2">Code inbox</h1>
      <p className="mt-4 max-w-[60ch] text-muted">
        No text message or email is really sent in development. The sign-in codes are shown here instead,
        newest first. This page checks for new codes every 3 seconds and does not exist on the real site.
      </p>
      <AutoRefresh seconds={3} />
      <Suspense fallback={<p className="mt-8 text-muted">Loading…</p>}>
        <Messages />
      </Suspense>
    </div>
  );
}

async function Messages() {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return <p className="mt-8 text-muted">The local database is not set up yet.</p>;
  }
  const { data, error } = await createAdminSupabase()
    .from("dev_outbox")
    .select("id, channel, recipient, code, created_at")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    return (
      <p role="alert" className="mt-8 text-danger">
        Could not read the inbox: {error.message}
      </p>
    );
  }
  if (!data || data.length === 0) {
    return (
      <p className="mt-8 rounded-card border border-line bg-card p-5 text-muted" data-testid="outbox-empty">
        No codes yet. Ask for a code on the sign-in page and it appears here.
      </p>
    );
  }

  const formatter = new Intl.DateTimeFormat("en-IN", {
    timeStyle: "medium",
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  });
  return (
    <ul className="mt-8 flex list-none flex-col gap-3 p-0" data-testid="outbox-list">
      {data.map((row) => (
        <li
          key={row.id}
          className="flex flex-col gap-3 rounded-card border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
          data-testid="outbox-row"
        >
          <div className="min-w-0">
            <p className="type-label text-accent">{row.channel === "sms" ? "Text message" : "Email"}</p>
            <p className="mt-1 text-sm break-all text-ink">To: {row.recipient}</p>
            <p className="mt-1 text-xs text-muted">
              {formatter.format(new Date(row.created_at))} (India time)
            </p>
          </div>
          <div className="flex items-center gap-3">
            <p className="font-mono text-[26px] tracking-[0.25em] text-ink" data-testid="outbox-code">
              {row.code}
            </p>
            <CopyButton value={row.code} />
          </div>
        </li>
      ))}
    </ul>
  );
}
