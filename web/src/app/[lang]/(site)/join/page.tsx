import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { isDevLike } from "@/config/env";
import { ApplyForm, type ApplyInitial } from "@/components/studio/ApplyForm";
import type { Profile } from "@/config/creator-studio";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { getCurrentUser } from "@/lib/auth/user";
import { isStaff } from "@/lib/otp/rules";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/styles/studio.css";

export const metadata: Metadata = {
  title: "Join as a Creator",
  description: "Photographers, film makers, makeup artists and salons: apply to join FRAMESETU. Free while we launch in Raigad.",
};

const STEPS = [
  ["Apply", "Answer a few simple questions. It takes about ten minutes."],
  ["We read it", "The FrameSetu team reads your application and may call you."],
  ["Add your work", "You send your best photos and videos, and confirm you may show them."],
  ["Go live", "The team approves your page. Customers can then find you and send enquiries."],
] as const;

export default function JoinPage({ searchParams }: PageProps<"/[lang]/join">) {
  return (
    <div className="cs-join wrap">
      <Suspense fallback={null}>
        <JoinBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function JoinBody({ searchParams }: { searchParams: PageProps<"/[lang]/join">["searchParams"] }) {
  const locale = await getLocale();
  const user = await getCurrentUser();
  const q = await searchParams;
  const again = (Array.isArray(q.again) ? q.again[0] : q.again) === "1";
  const signIn = `${localizedPath(locale, "/sign-in")}?next=${encodeURIComponent(localizedPath(locale, "/join"))}`;
  // Creators have no sign-in of their own: they use the same one as everyone, and it brings them back to their area.
  const creatorSignIn = `${localizedPath(locale, "/sign-in")}?next=${encodeURIComponent(localizedPath(locale, "/creator"))}`;

  const intro = (
    <header className="cs-join-hero">
      <p className="type-eyebrow">For photographers, film makers, makeup artists and salons</p>
      <h1 className="type-h2">
        Your work deserves its <em>frame</em>.
      </h1>
      <p className="cs-join-lead">
        Join FRAMESETU and let customers across Raigad find you. It is free while we launch. Customers send you an enquiry, you answer them yourself, and there is no payment on the platform.
      </p>
      {user ? null : (
        <p className="cs-join-already">
          Already a creator? <Link href={creatorSignIn}>Sign in to your Creator Studio</Link>.
        </p>
      )}
      <ol className="cs-join-steps">
        {STEPS.map(([t, d], i) => (
          <li key={t}>
            <span aria-hidden="true">{i + 1}</span>
            <b>{t}</b>
            <small>{d}</small>
          </li>
        ))}
      </ol>
    </header>
  );

  if (!user) {
    return (
      <>
        {intro}
        <section className="cs-panel cs-join-gate">
          <h2>Start your application</h2>
          <p className="cs-lead">We check your mobile number with a code, so the team knows the application is from you. No password.</p>
          <Link href={signIn} className="cs-go cs-join-cta">Sign in to apply</Link>
        </section>
      </>
    );
  }

  // The team has its own accounts and cannot apply with them (the creator role and the team roles are kept apart).
  if (isStaff(user.roles)) {
    return (
      <>
        {intro}
        <section className="cs-panel cs-join-status" data-s="team">
          <h2>You are signed in with a team account</h2>
          <p className="cs-lead">Team accounts cannot apply as creators. To apply, sign out and use your own mobile number.</p>
        </section>
      </>
    );
  }

  // Already a creator: nothing to apply for. The one place to go is their own area.
  if (user.roles.includes("creator")) {
    return (
      <>
        {intro}
        <section className="cs-panel cs-join-status" data-s="approved">
          <h2>You are already a creator</h2>
          <p className="cs-lead">Your page, your photos and your details are in your Creator Studio.</p>
          <Link href={localizedPath(locale, "/creator")} className="cs-go cs-join-cta">Open your Creator Studio</Link>
        </section>
      </>
    );
  }

  const supabase = await createServerSupabase();
  const [{ data: app }, { data: creator }] = await Promise.all([
    supabase
      .from("creator_applications")
      .select("id, status, decision_note, business_name, payload, submitted_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("creators").select("id, status, slug").eq("user_id", user.id).maybeSingle(),
  ]);

  const year = new Date().getFullYear();
  const initial: ApplyInitial = {
    name: user.fullName ?? "",
    phone: (user.phone ?? "").replace(/^\+?91/, ""),
    email: user.email ?? "",
    saved: null,
  };

  const declinedAgain = app?.status === "declined" && again;
  if (app && !declinedAgain && (app.status === "submitted" || app.status === "approved" || app.status === "declined")) {
    const label = {
      submitted: ["Your application is with the team", "We are reading it. We will contact you on the number you gave. You do not need to do anything now."],
      approved: ["Your application is approved", "Welcome to FRAMESETU. The team has created your profile as a draft. Next you add your best photos and videos, then the team approves your page."],
      declined: ["We could not approve this application", "The team left a note below. You are welcome to talk to us."],
    }[app.status]!;
    return (
      <>
        {intro}
        <section className="cs-panel cs-join-status" data-s={app.status}>
          <p className="cs-eyebrow">{app.business_name}</p>
          <h2>{label[0]}</h2>
          <p className="cs-lead">{label[1]}</p>
          {app.decision_note ? <blockquote className="cs-quote">{app.decision_note}</blockquote> : null}
          {creator ? <p className="cs-note">Your profile is a {creator.status}.</p> : null}
          {app.status === "declined" ? (
            <Link href={`${localizedPath(locale, "/join")}?again=1`} className="cs-go cs-join-cta">Send a new application</Link>
          ) : null}
        </section>
      </>
    );
  }

  if (app && (app.status === "changes_requested" || declinedAgain)) {
    const saved = (app.payload as { profile: Profile; services: string[]; styles: string[]; workLinks: string[]; note: string } | null) ?? null;
    initial.saved = saved;
    return (
      <>
        {intro}
        <section className="cs-panel cs-join-status" data-s={app.status}>
          <h2>{declinedAgain ? "Send a new application" : "The team asked for a few changes"}</h2>
          {app.decision_note ? <blockquote className="cs-quote">{app.decision_note}</blockquote> : null}
          <p className="cs-lead">
            {declinedAgain
              ? "Your earlier answers are filled in. Change what the team pointed out, then send it again."
              : "Update your answers below and send them again."}
          </p>
        </section>
        <ApplyForm initial={initial} year={year} sample={isDevLike} />
      </>
    );
  }

  return (
    <>
      {intro}
      <ApplyForm initial={initial} year={year} sample={isDevLike} />
    </>
  );
}
