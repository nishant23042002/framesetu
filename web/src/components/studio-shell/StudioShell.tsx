import { cookies } from "next/headers";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { NoticeButton } from "@/components/notifications/NoticeButton";
import { NoticeCenter } from "@/components/notifications/NoticeCenter";
import { buildNoticeLabels } from "@/components/notifications/labels";
import { signOutPortalAction } from "@/components/portal/sign-out";
import { UserIcon } from "@/components/ui/icons";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { initialsOf } from "@/lib/auth/person";
import type { CurrentUser } from "@/lib/auth/user";
import type { Tally } from "@/lib/creators/tally";
import { istTime } from "@/lib/dates";
import { unreadCount } from "@/lib/notifications";
import { SESSION_UNTIL_COOKIE } from "@/lib/supabase/cookie-options";
import { createServerSupabase } from "@/lib/supabase/server";
import { CopyLink } from "./CopyLink";
import type { StudioSection } from "./sections";
import { StudioNav } from "./StudioNav";
import "@/styles/studio-frame.css";

export type StudioPage = { name: string; logoUrl: string | null; tally: Tally };

/**
 * The frame of the Creator Studio: who you are, whether customers can see you, and the five places you can go.
 * Nothing else lives here, so every screen starts the same calm way. The website's chrome is not here; this is
 * a working area.
 */
export async function StudioShell({
  user,
  page,
  sections,
  viewPath,
  children,
}: {
  user: CurrentUser;
  /** The creator's page, or null before the team has made one. */
  page: StudioPage | null;
  sections: StudioSection[];
  /** The public page's address, only while customers can open it. */
  viewPath: string | null;
  children: React.ReactNode;
}) {
  const until = Number((await cookies()).get(SESSION_UNTIL_COOKIE)?.value);
  const ends = Number.isFinite(until) && until > 0 ? new Date(until * 1000) : null;
  const { t, locale } = await getTranslator();
  const home = localizedPath(locale, "/creator");
  const unread = await unreadCount(await createServerSupabase(), user.id);
  const name = page?.name ?? user.fullName ?? "Your studio";

  return (
    <div className="pt st" data-area="creator">
      <div className="st-side">
        <Link className="st-brand" href={home} aria-label="Creator Studio, home">
          <span className="st-wm">
            <Wordmark label="FRAMESETU" className="block h-auto w-full" />
          </span>
          <b>Studio</b>
        </Link>

        <div className="st-who">
          <span className="st-logo" aria-hidden="true">
            {page?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={page.logoUrl} alt="" width={44} height={44} />
            ) : (
              initialsOf(name) || <UserIcon />
            )}
          </span>
          <span className="st-who-text">
            <b>{name}</b>
            {page ? (
              <span className="st-status" data-tone={page.tally.tone}>
                {page.tally.label}
              </span>
            ) : null}
          </span>
        </div>

        <StudioNav sections={sections} label="Creator Studio" />

        {viewPath ? (
          // A full page load on purpose: the website has its own frame and styles.
          <a className="st-view" href={viewPath}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 5h6v6M19 5l-8 8M17 14v5H5V7h5" />
            </svg>
            <span>View my page</span>
          </a>
        ) : null}

        <div className="st-tools">
          <button type="button" className="st-me" popoverTarget="st-menu" aria-label="Studio menu">
            <span className="st-me-face" aria-hidden="true">
              {initialsOf(user.fullName) || <UserIcon />}
            </span>
            <span className="st-me-name" aria-hidden="true">
              {user.fullName ?? "Account"}
            </span>
          </button>
          <NoticeButton unread={unread} label={t("header.notifications")} unreadTemplate={t("header.unread", { n: "{n}" })} />
        </div>
      </div>

      <div id="st-menu" className="st-menu" popover="auto">
        <p className="st-menu-who">
          <b>{user.fullName ?? "Signed in"}</b>
          {ends ? <small>Signed in until {istTime(ends)}</small> : null}
        </p>
        {viewPath ? <CopyLink path={viewPath} /> : null}
        {/* Full page loads on purpose: the website has its own frame and styles. */}
        <a className="st-item" href={localizedPath(locale, "/account")}>
          Account
        </a>
        <a className="st-item" href={localizedPath(locale, "/")}>
          Website
        </a>
        <ThemeToggle toDarkLabel={t("theme.switchToDark")} toLightLabel={t("theme.switchToLight")} className="st-item st-theme" />
        <form action={signOutPortalAction}>
          <input type="hidden" name="to" value="/" />
          <button type="submit" className="st-item st-out">
            Sign out
          </button>
        </form>
      </div>

      <main id="main" className="pt-main st-main">
        {children}
      </main>
      <NoticeCenter labels={buildNoticeLabels(t)} />
    </div>
  );
}
