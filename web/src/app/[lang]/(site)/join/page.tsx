import { SUBSCRIPTION } from "@/config/billing";
import { formatMoney } from "@/lib/money/format";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { devToolsOn } from "@/config/env";
import { site } from "@/config/site";
import { ApplicationSummary } from "@/components/creator/ApplicationSummary";
import { WithdrawApplication } from "@/components/creator/WithdrawApplication";
import { ApplyForm, type ApplyInitial } from "@/components/studio/ApplyForm";
import { buildApplyLabels } from "@/components/studio/apply-labels";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { getCurrentUser } from "@/lib/auth/user";
import { applicationSchema } from "@/lib/creators/application";
import { readFeedback } from "@/lib/creators/review";
import { applicationRef, istDateTime } from "@/lib/dates";
import { isStaff } from "@/lib/otp/rules";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/styles/studio.css";

export const metadata: Metadata = {
  title: "Join as a Creator",
  description: "Photographers, film makers, makeup artists and salons: apply to join FRAMESETU. Free to register. We are starting in Raigad.",
};

const STEPS = [
  ["Apply", "Answer a few simple questions. It takes about ten minutes."],
  ["We read it", "The FrameSetu team reads your application and may call you."],
  ["Add your work", "You send your best photos and videos, and confirm you may show them."],
  ["Go live", "The team approves your page. Subscribe for ₹999 a month and customers can find you and send enquiries."],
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
  const { t, locale } = await getTranslator();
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
        Join FRAMESETU and let customers across Raigad find you. Customers send you an enquiry and you answer them yourself.
      </p>
      {user ? null : (
        <p className="cs-join-already">
          Already a creator? <Link href={creatorSignIn}>Sign in to your Creator Studio</Link>.
        </p>
      )}
      <aside className="cs-join-fee" aria-label="What it costs">
        <div>
          <b>Free to register</b>
          <span>Apply, build your page and get it approved at no cost.</span>
        </div>
        <div>
          <b>{formatMoney(SUBSCRIPTION.amountMinor)} / month</b>
          <span>Paid only after the team approves your page, to be shown on the website. FrameSetu does not guarantee a fixed number of enquiries or bookings.</span>
        </div>
      </aside>
      <ol className="cs-join-steps">
        {STEPS.map(([title, text], i) => (
          <li key={title}>
            <span aria-hidden="true">{i + 1}</span>
            <b>{title}</b>
            <small>{text}</small>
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
          <h2>{t("join.signInTitle")}</h2>
          <p className="cs-lead">{t("join.signInLead")}</p>
          <Link href={signIn} className="cs-go cs-join-cta">{t("join.signInCta")}</Link>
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
          <p className="cs-lead">Team accounts cannot apply as creators. To apply, sign out and use your own mobile number or email.</p>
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
  const { data: app, error } = await supabase
    .from("creator_applications")
    .select("id, status, decision_note, business_name, payload, submitted_at, reviewed_at, section_feedback, revision_count")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  // A failed read must not look like "you have not applied yet" and hand out an empty form.
  if (error) throw new Error(`Could not read the application: ${error.message}`);

  const parsed = app ? applicationSchema.safeParse(app.payload) : null;
  const saved = parsed?.success ? parsed.data : null;
  // After a decline or a withdrawal, "?again=1" opens the form with the earlier answers.
  const over = app?.status === "declined" || app?.status === "withdrawn";

  if (app && (app.status === "submitted" || app.status === "approved" || (over && !again))) {
    const reference = applicationRef(app.id);
    const title = {
      submitted: t("join.receivedTitle"),
      approved: t("join.approvedTitle"),
      declined: t("join.declinedTitle"),
      withdrawn: t("join.withdrawnTitle"),
    }[app.status];
    const lead = {
      submitted: t("join.receivedLead"),
      approved: t("join.approvedLead"),
      declined: t("join.declinedLead"),
      withdrawn: t("join.withdrawnLead"),
    }[app.status];
    return (
      <>
        <section className="cs-panel cs-join-status cs-hub" data-s={app.status}>
          <p className="cs-eyebrow">{app.business_name}</p>
          <h2>{title}</h2>
          <p className="cs-lead">{lead}</p>
          {app.status === "declined" && app.decision_note ? <blockquote className="cs-quote">{app.decision_note}</blockquote> : null}

          <dl className="cs-ref">
            <div>
              <dt>{t("join.reference")}</dt>
              <dd>{reference}</dd>
            </div>
            <div>
              <dt>{t("join.submittedAt")}</dt>
              <dd>
                <time dateTime={app.submitted_at}>{istDateTime(app.submitted_at)}</time>
                {app.revision_count > 1 ? <span> · {t("join.sentTimes", { n: app.revision_count })}</span> : null}
              </dd>
            </div>
          </dl>

          {app.status === "submitted" ? (
            <>
              <ol className="cs-track" aria-label={t("join.progressLabel")}>
                {(
                  [
                    ["done", t("join.stage1"), t("join.stage1Note")],
                    ["now", t("join.stage2"), t("join.stage2Note")],
                    ["next", t("join.stage3"), t("join.stage3Note")],
                  ] as const
                ).map(([state, stage, note], i) => (
                  <li key={stage} data-state={state} aria-current={state === "now" ? "step" : undefined}>
                    <span aria-hidden="true">{state === "done" ? "✓" : i + 1}</span>
                    <b>{stage}</b>
                    <small>{note}</small>
                  </li>
                ))}
              </ol>
              <p className="cs-note">{t("join.waitNote")}</p>
              <p className="cs-note">{t("join.questions", { email: site.email, phone: site.phone })}</p>
            </>
          ) : null}

          {saved ? <ApplicationSummary input={saved} title={t("join.review")} /> : null}

          {app.status === "submitted" ? (
            <WithdrawApplication
              applicationId={app.id}
              userId={user.id}
              labels={{
                withdraw: t("join.withdraw"),
                title: t("join.withdrawTitle"),
                text: t("join.withdrawText"),
                confirm: t("join.withdrawConfirm"),
                keep: t("join.withdrawKeep"),
                busy: t("join.withdrawing"),
                error: t("join.withdrawError"),
              }}
            />
          ) : null}
          {over ? (
            <Link href={`${localizedPath(locale, "/join")}?again=1`} className="cs-go cs-join-cta">{t("join.sendNew")}</Link>
          ) : null}
        </section>
      </>
    );
  }

  const mode = app?.status === "changes_requested" ? "changes" : app && over ? "again" : "new";
  const initial: ApplyInitial = {
    name: user.fullName ?? "",
    phone: (user.phone ?? user.contactPhone ?? "").replace(/^\+?91/, ""),
    email: user.email ?? "",
    saved: mode === "new" ? null : saved,
  };

  return (
    <>
      {mode === "new" ? intro : null}
      <ApplyForm
        initial={initial}
        year={new Date().getFullYear()}
        sample={devToolsOn}
        userId={user.id}
        version={app ? `${app.id}:${app.revision_count}:${app.status}` : "new"}
        labels={buildApplyLabels(t)}
        feedback={mode === "changes" ? readFeedback(app?.section_feedback) : {}}
        decisionNote={mode === "new" ? null : (app?.decision_note ?? null)}
        mode={mode}
      />
    </>
  );
}
