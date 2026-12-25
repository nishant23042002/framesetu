import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AccountSignOut,
  AccountTabs,
  NoticesPreview,
  ProfileForm,
  SavedCreators,
  ShortlistNext,
  ShortlistValue,
  type AccountTab,
} from "@/components/account/AccountParts";
import { UserIcon } from "@/components/ui/icons";
import { features } from "@/config/flags";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { requireUser } from "@/lib/auth/guards";
import { initialsOf } from "@/lib/auth/person";
import { maskEmail, maskPhone } from "@/lib/auth/phone";
import { creatorStatusFor } from "@/lib/creators/application-status";
import { applicationRef, istDateTime } from "@/lib/dates";
import { listNotices } from "@/lib/notifications";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/styles/account-page.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getTranslator();
  return { title: t("account.metaTitle"), description: t("account.metaDescription"), robots: { index: false, follow: false } };
}

export default function AccountPage() {
  return (
    <div className="ac">
      <Suspense fallback={<Waiting />}>
        <Account />
      </Suspense>
    </div>
  );
}

/** The shape of the page while the details load, so nothing jumps when they arrive. */
function Waiting() {
  return (
    <div className="ac-wait" aria-busy="true">
      <span />
      <span />
      <span />
    </div>
  );
}

async function Account() {
  const { t, locale } = await getTranslator();
  const to = (path: string) => localizedPath(locale, path);
  const user = await requireUser("/account", locale);
  const db = await createServerSupabase();
  const [status, notices, latest] = await Promise.all([
    creatorStatusFor(db, user.id, user.roles),
    listNotices(db, user.id, 8),
    db.from("creator_applications").select("id, status, submitted_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const application = latest.data;
  const applies = !user.isStaff && features.creatorSignup;

  // Where the application stands, in two words for its tile and in one sentence inside it.
  const state = status === "creator" ? "approved" : (application?.status ?? "none");
  const about =
    {
      approved: { short: t("account.stateApproved"), long: t("account.applicationApproved"), tone: "ok" as const },
      submitted: { short: t("account.stateSubmitted"), long: t("account.applicationSubmitted"), tone: undefined },
      changes_requested: { short: t("account.stateChanges"), long: t("account.applicationChanges"), tone: "warn" as const },
      declined: { short: t("account.stateDeclined"), long: t("account.applicationDeclined"), tone: "danger" as const },
      withdrawn: { short: t("account.stateWithdrawn"), long: t("account.applicationWithdrawn"), tone: undefined },
    }[state as string] ?? { short: t("account.stateNone"), long: t("account.applicationNone"), tone: undefined };
  const reached = state === "approved" ? 3 : state === "submitted" || state === "changes_requested" || state === "declined" ? 1 : 0;
  const stops = [t("account.trackSent"), t("account.trackCheck"), t("account.trackStudio")];

  // The one thing worth doing now. When nothing is pressing, it is about the shortlist (which only the browser knows).
  const next = user.isStaff
    ? { text: t("account.teamNote"), cta: t("account.teamOpen"), href: to("/admin") }
    : status === "creator"
      ? { text: t("account.applicationApproved"), cta: t("account.applicationStudio"), href: to("/creator") }
      : state === "changes_requested"
        ? { text: t("welcome.statusChanges"), cta: t("account.applicationOpen"), href: to("/join") }
        : state === "submitted"
          ? { text: t("welcome.statusSubmitted"), cta: t("account.applicationOpen"), href: to("/join") }
          : state === "declined"
            ? { text: t("welcome.statusDeclined"), cta: t("account.applicationOpen"), href: to("/join") }
            : !user.fullName
              ? { text: t("account.nextName"), cta: t("account.nextNameCta"), href: "#profile" }
              : null;

  const unread = notices.filter((n) => n.unread).length;
  const tabs: AccountTab[] = [];
  if (features.shortlist) {
    tabs.push({
      id: "shortlist",
      label: t("account.shortlistTitle"),
      value: <ShortlistValue template={t("account.shortlistCount", { n: "{n}" })} />,
      panel: (
        <>
          <h2>{t("account.shortlistTitle")}</h2>
          <SavedCreators
            browseHref={to("/#creators")}
            labels={{
              empty: t("account.shortlistEmpty"),
              browse: t("account.shortlistBrowse"),
              remove: t("account.shortlistRemove", { name: "{name}" }),
              note: t("account.shortlistNote"),
            }}
          />
          {!features.enquiries && !user.isStaff ? (
            <section className="ac-soon" aria-labelledby="ac-enquiries">
              <h3 id="ac-enquiries">{t("account.enquiriesTitle")}</h3>
              <p>{t("account.enquiriesSoon")}</p>
            </section>
          ) : null}
        </>
      ),
    });
  }
  if (applies) {
    tabs.push({
      id: "application",
      label: t("account.applicationTile"),
      value: about.short,
      tone: about.tone,
      panel: (
        <>
          <h2>{t("account.applicationTitle")}</h2>
          <ol className="ac-track" data-state={state}>
            {stops.map((stop, i) => {
              const at = i < reached ? "done" : i === reached && reached > 0 ? "now" : "next";
              return (
                <li key={stop} data-at={at} aria-current={at === "now" ? "step" : undefined}>
                  {stop}
                </li>
              );
            })}
          </ol>
          <p className="ac-state" data-tone={about.tone}>
            {about.long}
          </p>
          {application && status !== "creator" ? (
            <p className="ac-meta">
              {t("account.reference", { ref: applicationRef(application.id) })}, {istDateTime(application.submitted_at)}
            </p>
          ) : null}
          <a className="ac-btn" href={status === "creator" ? to("/creator") : to("/join")}>
            {status === "creator" ? t("account.applicationStudio") : application ? t("account.applicationOpen") : t("account.applicationApply")}
          </a>
        </>
      ),
    });
  }
  tabs.push({
    id: "notifications",
    label: t("account.noticesTitle"),
    value: unread > 0 ? t("account.noticesNew", { n: unread }) : t("account.noticesClear"),
    tone: unread > 0 ? "new" : undefined,
    panel: (
      <>
        <h2>{t("account.noticesTitle")}</h2>
        <NoticesPreview notices={notices} labels={{ empty: t("notices.empty"), markAll: t("notices.markAll"), new: t("notices.new") }} />
      </>
    ),
  });
  tabs.push({
    id: "profile",
    label: t("account.profileTile"),
    value: user.fullName ? t("account.profileDone") : t("account.profileMissing"),
    tone: user.fullName ? undefined : "warn",
    panel: (
      <>
        <h2>{t("account.profileTitle")}</h2>
        <div className="ac-profile">
          <ProfileForm
            name={user.fullName ?? ""}
            language={user.locale}
            // A number we can reach them on is only asked when the account has no verified mobile of its own.
            contactPhone={user.phoneVerified ? null : (user.contactPhone ?? "").replace(/^\+91/, "")}
            labels={{
              name: t("account.nameLabel"),
              language: t("account.languageLabel"),
              languageNote: t("account.languageNote"),
              languages: [
                ["en", t("account.langEn")],
                ["mr", t("account.langMr")],
                ["hi", t("account.langHi")],
              ],
              contact: t("account.contactLabel"),
              contactHint: t("account.contactHint"),
              save: t("account.save"),
              saving: t("account.saving"),
              saved: t("account.saved"),
              errors: { name: t("account.nameError"), phone: t("account.phoneError"), form: t("account.saveError") },
            }}
          />
          <dl className="ac-contacts">
            <div>
              <dt>{t("account.mobile")}</dt>
              <dd>
                {user.phone ? maskPhone(user.phone) : t("account.notGiven")}
                {user.phone ? <Verified ok={user.phoneVerified} yes={t("account.verified")} no={t("account.notVerified")} /> : null}
              </dd>
            </div>
            <div>
              <dt>{t("account.email")}</dt>
              <dd>
                {user.email ? maskEmail(user.email) : t("account.notGiven")}
                {user.email ? <Verified ok={user.emailVerified} yes={t("account.verified")} no={t("account.notVerified")} /> : null}
              </dd>
            </div>
          </dl>
        </div>
      </>
    ),
  });

  // Open on what the line above does not already say: unread news, then a missing name, then the shortlist.
  const first = unread > 0 ? "notifications" : !user.fullName ? "profile" : tabs[0]!.id;

  return (
    <>
      <header className="ac-head">
        <span className="ac-avatar" aria-hidden="true">
          {initialsOf(user.fullName) || <UserIcon />}
        </span>
        <div className="ac-who">
          <h1>{user.fullName ?? t("account.title")}</h1>
          <p>{user.phone ? maskPhone(user.phone) : user.email ? maskEmail(user.email) : ""}</p>
        </div>
        <AccountSignOut label={t("account.signOut")} />
      </header>

      <div className="ac-next">
        {next ? (
          <>
            <p>{next.text}</p>
            <a className="ac-btn" href={next.href}>
              {next.cta}
            </a>
          </>
        ) : (
          <ShortlistNext
            browseHref={to("/#creators")}
            labels={{
              empty: t("account.nextShortlist"),
              emptyCta: t("account.nextShortlistCta"),
              some: t("account.nextSaved", { n: "{n}" }),
              someCta: t("account.nextSavedCta"),
            }}
          />
        )}
      </div>

      <AccountTabs tabs={tabs} initial={first} label={t("account.sectionsLabel")} />
    </>
  );
}

function Verified({ ok, yes, no }: { ok: boolean; yes: string; no: string }) {
  return <em data-ok={ok ? "" : undefined}>{ok ? yes : no}</em>;
}
