import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ShareButton, ShowPageButton } from "@/components/creator/home/PageActions";
import { EmailVerify, SubmitPage } from "@/components/creator/GoLive";
import { SUBSCRIPTION } from "@/config/billing";
import { devToolsOn, env } from "@/config/env";
import { features } from "@/config/flags";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { dayPartInIndia, firstNameOf } from "@/lib/auth/person";
import { loadBilling } from "@/lib/billing/load";
import { journey } from "@/lib/creators/journey";
import { pageStrength, type PageFacts } from "@/lib/creators/overview";
import { readiness } from "@/lib/creators/readiness";
import { tally } from "@/lib/creators/tally";
import { loadWorkspace } from "@/lib/creators/workspace";
import { formatMoney } from "@/lib/money/format";
import { currentSmsProvider } from "@/lib/otp/channels";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/styles/creator-home.css";
import "@/styles/studio-home.css";

export const metadata: Metadata = { title: "Home" };

export default function CreatorHome() {
  return (
    <Suspense fallback={null}>
      <Body />
    </Suspense>
  );
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const GREETING = { morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening", hello: "Hello" } as const;

/** One line of the list: done, waiting on someone else, or the creator's to do (with its one control). */
type Step = { key: string; title: string; why?: string; done?: boolean; waiting?: boolean; body?: React.ReactNode };

async function Body() {
  const locale = await getLocale();
  const at = (path: string) => localizedPath(locale, path);
  const user = await requireRole("creator", at("/creator"), locale);
  const w = await loadWorkspace(user.id);

  if (!w.creator || !w.profile) {
    return (
      <div className="ch">
        <section className="ch-card ch-empty">
          <span className="ch-empty-mark" aria-hidden="true" />
          <h2>Your creator page</h2>
          <p>There is no creator page for you yet. It is created when the team approves your application.</p>
          <Link href={at("/join")} className="ch-btn">
            Go to your application
          </Link>
        </section>
      </div>
    );
  }

  const c = w.creator;
  const p = w.profile;
  const supabase = await createServerSupabase();
  const [b, { count: packageCount }] = await Promise.all([
    loadBilling(c.id),
    supabase.from("packages").select("id", { count: "exact", head: true }).eq("creator_id", c.id).eq("active", true),
  ]);

  const smsOff = currentSmsProvider() === "none";
  const { steps, ready } = readiness(w, smsOff);
  const paid = b.state === "active" || b.state === "ending";
  const approved = c.status === "approved";
  const reachable = approved && paid;
  const open = reachable && !c.paused;
  const sending = c.status === "draft" || c.status === "rejected";
  const j = journey({ status: c.status, readyToSend: ready, subscription: b.state });
  const state = tally(c.status, b.state, b.daysLeft, c.paused);
  const publicPath = at(`/creators/${w.areaSlug ?? "raigad"}/${c.slug}`);
  const cover = w.photos.find((x) => x.id === c.coverId) ?? w.photos[0];
  // Paying is the one thing only the card above the list can lead to.
  const payCta = !reachable && approved ? j.cta : null;

  const facts: PageFacts = {
    profile: p,
    services: w.services,
    styles: w.styles,
    approved: w.items.approved,
    pending: w.items.pending,
    rejected: w.items.rejected,
    total: w.items.total,
    minItems: w.minItems,
    packages: packageCount ?? 0,
    hasLogo: Boolean(c.logoUrl),
    emailVerified: w.emailVerified,
  };

  const verify = (
    <div id="email">
      <EmailVerify current={user.email ?? p.email} dev={devToolsOn} />
    </div>
  );
  const go = (href: string, label: string) => (
    <Link className="sx-btn sx-primary" href={at(href)}>
      {label}
    </Link>
  );

  let list: Step[];
  let done: number;
  let total: number;
  if (sending) {
    const by = Object.fromEntries(steps.map((s) => [s.key, s]));
    const missing = Math.max(0, w.minItems - w.items.total);
    const slots = (
      <ul className="sh-slots" aria-label={`${Math.min(w.items.total, w.minItems)} of ${w.minItems} photos added`}>
        {Array.from({ length: w.minItems }, (_, i) => (
          <li key={i} data-full={i < w.items.total ? "" : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {w.photos[i] ? <img src={w.photos[i].thumb} alt="" loading="lazy" /> : null}
          </li>
        ))}
      </ul>
    );
    list = [
      by.email!.done
        ? { key: "email", title: by.email!.label, done: true }
        : { key: "email", title: "Confirm your email", why: "We send a 6-digit code to it.", body: verify },
      by.profile!.done
        ? { key: "profile", title: by.profile!.label, done: true }
        : { key: "profile", title: "Fill in your profile", why: "Your name, what you do, your services and places.", body: go("/creator/profile", "Fill in my profile") },
      by.photos!.done
        ? { key: "photos", title: by.photos!.label, done: true }
        : {
            key: "photos",
            title: `Add ${missing} more ${missing === 1 ? "photo" : "photos"}`,
            why: `Your best work. A page needs ${w.minItems} photos.`,
            body: (
              <>
                {slots}
                {go("/creator/photos", "Add photos")}
              </>
            ),
          },
      by.phone!.done
        ? { key: "phone", title: by.phone!.label, done: true }
        : {
            key: "phone",
            title: "Confirm your mobile number",
            why: smsOff
              ? "Someone from the team calls you. There is nothing to do here, and you can carry on with the rest."
              : "Sign out and sign in again with a code sent to your mobile.",
            waiting: true,
          },
      {
        key: "send",
        title: "Send your page to the team",
        why: "We check it before customers see it. Sending is free.",
        body: <SubmitPage rightsDone={Boolean(c.rightsDeclaredAt)} ready={ready} blockers={[]} />,
      },
    ];
    done = list.filter((s) => s.done).length;
    total = list.length;
  } else {
    const strength = pageStrength(facts);
    list = strength.todo.map((t) => ({
      key: t.key,
      title: t.title,
      why: t.why,
      body: t.key === "email" ? verify : go(t.href, t.action),
    }));
    done = strength.done;
    total = strength.total;
  }
  // Only one step is open at a time: the first the creator can act on.
  const current = list.find((s) => !s.done && !s.waiting && (s.key !== "send" || ready)) ?? list.find((s) => !s.done);

  return (
    <div className="sh" data-studio-page="home">
      <header className="sx-head">
        <h1>
          {GREETING[dayPartInIndia(new Date())]}
          {firstNameOf(user.fullName) ? `, ${firstNameOf(user.fullName)}` : ""}
        </h1>
        {c.isDemo ? <span className="sh-tag">Sample profile</span> : null}
      </header>

      <section className="sh-status" aria-labelledby="sh-status-title">
        <div className="sh-status-text">
          <span className="sh-pill" data-tone={state.tone}>
            {state.label}
          </span>
          <h2 id="sh-status-title">{open ? "Your page is live" : reachable ? "Your page is hidden" : j.headline}</h2>
          <p>{open ? "Customers can find it, and you can send it to anyone." : reachable ? "Customers cannot open it. Nothing is deleted." : j.text}</p>
          {c.status === "rejected" && c.statusReason ? <blockquote>{c.statusReason}</blockquote> : null}

          {open ? (
            <>
              <p className="sh-url">{`${new URL(env.NEXT_PUBLIC_SITE_URL).host}${publicPath}`}</p>
              <div className="sh-actions">
                {/* A full page load on purpose: the website has its own frame and styles. */}
                <a className="sx-btn sx-gold" href={publicPath}>
                  View page
                </a>
                <ShareButton path={publicPath} title={p.business} />
              </div>
            </>
          ) : reachable ? (
            <div className="sh-actions">
              <ShowPageButton />
            </div>
          ) : (
            <>
              <ol className="sh-track" aria-label="Your progress">
                {j.steps.map((s) => (
                  <li key={s.key} data-state={s.state} aria-current={s.state === "current" ? "step" : undefined}>
                    {s.label}
                  </li>
                ))}
              </ol>
              {payCta ? (
                <div className="sh-actions">
                  <Link className="sx-btn sx-gold" href={at(payCta.href)}>
                    {payCta.label}
                  </Link>
                </div>
              ) : null}
            </>
          )}
        </div>
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="sh-status-cover" src={cover.large} alt="" />
        ) : null}
      </section>

      <div className="sh-grid">
        <section className="sx-card sh-steps" aria-labelledby="sh-steps-title">
          <div className="sh-steps-head">
            <h2 id="sh-steps-title">{sending ? "Get your page ready" : list.length ? "Make your page better" : "Your page has everything"}</h2>
            <p>
              {done} of {total} done
            </p>
            <div className="sh-bar" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => (
                <i key={i} data-on={i < done ? "" : undefined} />
              ))}
            </div>
          </div>
          {list.length ? (
            <ul className="sh-list">
              {list.map((s) => (
                <li key={s.key} id={s.key === "send" ? "send" : undefined} data-done={s.done ? "" : undefined} data-waiting={s.waiting ? "" : undefined}>
                  {s.done ? (
                    <div className="sh-row">
                      <span className="sh-mark" aria-hidden="true" />
                      <span className="sh-title">{s.title}</span>
                      <span className="sr-only">Done</span>
                    </div>
                  ) : (
                    <details name="sh-step" open={s.key === current?.key}>
                      <summary className="sh-row">
                        <span className="sh-mark" aria-hidden="true" />
                        <span className="sh-title">{s.title}</span>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M9 6l6 6-6 6" />
                        </svg>
                      </summary>
                      <div className="sh-body">
                        {s.why ? <p>{s.why}</p> : null}
                        {s.body}
                      </div>
                    </details>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="sh-all">Nothing left to do. Keep your photos and prices fresh.</p>
          )}
        </section>

        <div className="sh-side">
          <section className="sx-card sh-mini" aria-labelledby="sh-enq">
            <span className="sh-mini-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 5h16v11.5H10L5.5 20v-3.5H4zM8 9.5h8M8 12.5h5" />
              </svg>
            </span>
            <div>
              <h2 id="sh-enq">{features.enquiries ? "No enquiries yet" : "Enquiries open soon"}</h2>
              <p>{features.enquiries ? "New messages from customers appear here." : "Messages from customers will appear here."}</p>
            </div>
          </section>

          <section className="sx-card sh-plan" aria-labelledby="sh-plan">
            <div>
              <h2 id="sh-plan">Your plan</h2>
              <p className="sh-big">
                {paid ? (
                  <>
                    <b>{b.daysLeft}</b> {b.daysLeft === 1 ? "day left" : "days left"}
                  </>
                ) : (
                  <>
                    <b>{formatMoney(SUBSCRIPTION.amountMinor)}</b> a month
                  </>
                )}
              </p>
              <p>
                {paid
                  ? `Paid until ${day(b.validUntil!)}`
                  : b.state === "lapsed"
                    ? `Ended on ${day(b.validUntil!)}`
                    : approved
                      ? "Not started"
                      : "Free until the team approves your page"}
              </p>
            </div>
            {approved && !payCta ? (
              <Link className="sx-btn sx-quiet" href={at("/creator/subscription")}>
                Renew
              </Link>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
