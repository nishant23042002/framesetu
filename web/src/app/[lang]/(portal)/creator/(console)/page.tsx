import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmailVerify, SubmitPage } from "@/components/creator/GoLive";
import { isDevLike } from "@/config/env";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { loadWorkspace } from "@/lib/creators/workspace";

export const metadata: Metadata = { title: "Overview" };

export default function CreatorHome() {
  return (
    <Suspense fallback={null}>
      <Body />
    </Suspense>
  );
}

const STATE = {
  draft: ["Your page is a draft", "Finish the steps below, then send it to the team. Customers cannot see it yet."],
  pending: ["Your page is with the team", "We are checking it. You can keep adding photos. We will tell you when it is decided."],
  approved: ["Your page is live", "Customers can find you and see your page."],
  rejected: ["The team asked for changes", "Read the note below, update your page, and send it again."],
  suspended: ["Your page is paused", "Please contact the FrameSetu team."],
} as const;

async function Body() {
  const locale = await getLocale();
  const user = await requireRole("creator", localizedPath(locale, "/creator"), locale);
  const w = await loadWorkspace(user.id);

  if (!w.creator || !w.profile) {
    return (
      <section className="cs-panel">
        <h2>Your creator page</h2>
        <p className="cs-lead">There is no creator page for you yet. It is created when the team approves your application.</p>
        <Link href={localizedPath(locale, "/join")} className="cs-go cs-join-cta">Go to your application</Link>
      </section>
    );
  }

  const c = w.creator;
  const p = w.profile;
  const profileDone = p.business.trim().length > 1 && p.crafts.length > 0 && w.services.length > 0 && p.areas.length > 0;
  const photosDone = w.items.total >= w.minItems;
  const rightsDone = Boolean(c.rightsDeclaredAt);
  const steps: { label: string; done: boolean; href?: string }[] = [
    { label: "Your mobile number is verified", done: w.phoneVerified },
    { label: "Your email address is verified", done: w.emailVerified },
    { label: "Your profile is filled in", done: profileDone, href: "/creator/profile" },
    { label: `At least ${w.minItems} photos added (you have ${w.items.total})`, done: photosDone, href: "/creator/photos" },
  ];
  const blockers = steps.filter((s) => !s.done).map((s) => s.label);
  const ready = blockers.length === 0;
  const [title, text] = STATE[c.status];
  // The send-your-page steps belong to a page that has not been sent, or came back. A page that is with the team or
  // already live shows where it stands instead, so the overview never says "live" and "not ready" together.
  const sending = c.status === "draft" || c.status === "rejected";

  return (
    <>
      <section className="cs-panel" data-s={c.status}>
        <p className="cs-eyebrow">{p.business}</p>
        <h2>{title}</h2>
        <p className="cs-lead">{text}</p>
        {c.status === "rejected" && c.statusReason ? <blockquote className="cs-quote">{c.statusReason}</blockquote> : null}
        {c.isDemo ? <p className="cs-note">This is a placeholder profile for development.</p> : null}
      </section>

      {sending ? (
        <section className="cs-panel">
          <h2>Before you send your page</h2>
          <ul className="cs-check">
            {steps.map((s) => (
              <li key={s.label} data-done={s.done ? "" : undefined}>
                <span aria-hidden="true">{s.done ? "✓" : ""}</span>
                {s.href && !s.done ? <Link href={localizedPath(locale, s.href)}>{s.label}</Link> : <b>{s.label}</b>}
              </li>
            ))}
          </ul>
          {!w.emailVerified ? (
            <div className="cs-block">
              <h3>Verify your email</h3>
              <EmailVerify current={user.email ?? p.email} dev={isDevLike} />
            </div>
          ) : null}
          {!w.phoneVerified ? (
            <p className="cs-warn" role="note">Your mobile number is not verified yet. Sign out and sign in again with a mobile code.</p>
          ) : null}
          <div className="cs-block">
            <h3>Send it to the team</h3>
            <SubmitPage rightsDone={rightsDone} ready={ready} blockers={blockers} />
          </div>
        </section>
      ) : (
        <section className="cs-panel">
          <h2>Your page at a glance</h2>
          <ul className="cs-check">
            <li data-done={w.items.total >= w.minItems ? "" : undefined}>
              <span aria-hidden="true">{w.items.total >= w.minItems ? "✓" : ""}</span>
              <Link href={localizedPath(locale, "/creator/photos")}>{w.items.total} photos added</Link>
            </li>
            <li data-done={profileDone ? "" : undefined}>
              <span aria-hidden="true">{profileDone ? "✓" : ""}</span>
              <Link href={localizedPath(locale, "/creator/profile")}>{profileDone ? "Profile filled in" : "Your profile needs a little more"}</Link>
            </li>
            <li data-done={w.emailVerified ? "" : undefined}>
              <span aria-hidden="true">{w.emailVerified ? "✓" : ""}</span>
              <b>{w.emailVerified ? "Email verified" : "Email not verified yet"}</b>
            </li>
          </ul>
          {!w.emailVerified ? (
            <div className="cs-block">
              <h3>Verify your email</h3>
              <p className="cs-note">The team uses it to reach you about your page.</p>
              <EmailVerify current={user.email ?? p.email} dev={isDevLike} />
            </div>
          ) : null}
        </section>
      )}
    </>
  );
}
