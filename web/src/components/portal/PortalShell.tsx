import Link from "next/link";
import { cookies } from "next/headers";
import { Wordmark } from "@/components/brand/Wordmark";
import { NoticeButton } from "@/components/notifications/NoticeButton";
import { NoticeCenter } from "@/components/notifications/NoticeCenter";
import { buildNoticeLabels } from "@/components/notifications/labels";
import { getTranslator } from "@/i18n/messages";
import { istTime } from "@/lib/dates";
import { unreadCount } from "@/lib/notifications";
import { createServerSupabase } from "@/lib/supabase/server";
import { SESSION_UNTIL_COOKIE } from "@/lib/supabase/cookie-options";
import type { CurrentUser } from "@/lib/auth/user";
import { PortalNav, type PortalNavItem } from "./PortalNav";
import { signOutPortalAction } from "./sign-out";

const ROLE_LABEL: Record<string, string> = { admin: "Admin", moderator: "Moderator", verifier: "Verifier", creator: "Creator", customer: "Customer" };

/**
 * The frame of the staff console and of the creator area: a slim header with the person, how long their sign-in
 * lasts and Sign out, and a navigation. There is no public website chrome here: these are working areas with
 * their own door. Everything inside is private (no-store) and kept out of search engines.
 */
export async function PortalShell({
  area,
  title,
  user,
  nav,
  loginPath,
  status,
  accountHref,
  children,
}: {
  area: "admin" | "creator";
  title: string;
  user: CurrentUser;
  nav: PortalNavItem[];
  loginPath: string;
  /** Extra sign in the top bar (the team's verification window). */
  status?: React.ReactNode;
  /** Where the person's name leads. */
  accountHref?: string;
  children: React.ReactNode;
}) {
  const until = Number((await cookies()).get(SESSION_UNTIL_COOKIE)?.value);
  const ends = Number.isFinite(until) && until > 0 ? new Date(until * 1000) : null;
  const { t } = await getTranslator();
  const unread = await unreadCount(await createServerSupabase(), user.id);
  const roles = user.roles.filter((r) => (area === "admin" ? ["admin", "moderator", "verifier"].includes(r) : r === "creator"));
  return (
    <div className="pt" data-area={area}>
      <header className="pt-top">
        <a className="pt-brand" href={`/${area}`} aria-label={`${title}, home`}>
          <span className="pt-wm"><Wordmark label="FRAMESETU" className="block h-auto w-full" /></span>
          <b>{title}</b>
        </a>
        <div className="pt-me">
          {status}
          <NoticeButton unread={unread} label={t("header.notifications")} unreadTemplate={t("header.unread", { n: "{n}" })} />
          {/* A full page load on purpose: the website has its own frame and styles. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="pt-site" href="/">
            Website
          </a>
          <WhoBlock href={accountHref}>
            <b>{user.fullName ?? "Signed in"}</b>
            <small>{roles.map((r) => ROLE_LABEL[r] ?? r).join(" · ")}{ends ? ` · until ${istTime(ends)}` : ""}</small>
          </WhoBlock>
          <form action={signOutPortalAction}>
            <input type="hidden" name="to" value={loginPath} />
            <button type="submit" className="pt-out">Sign out</button>
          </form>
        </div>
      </header>
      <div className="pt-body">
        <PortalNav items={nav} label={title} />
        <main id="main" className="pt-main">{children}</main>
      </div>
      <NoticeCenter labels={buildNoticeLabels(t)} />
    </div>
  );
}

function WhoBlock({ href, children }: { href?: string; children: React.ReactNode }) {
  return href ? (
    <Link className="pt-who" href={href}>
      {children}
    </Link>
  ) : (
    <span className="pt-who">{children}</span>
  );
}
