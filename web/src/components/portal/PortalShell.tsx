import { cookies } from "next/headers";
import { Wordmark } from "@/components/brand/Wordmark";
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
  children,
}: {
  area: "admin" | "creator";
  title: string;
  user: CurrentUser;
  nav: PortalNavItem[];
  loginPath: string;
  children: React.ReactNode;
}) {
  const until = Number((await cookies()).get(SESSION_UNTIL_COOKIE)?.value);
  const ends = Number.isFinite(until) && until > 0 ? new Date(until * 1000) : null;
  const roles = user.roles.filter((r) => (area === "admin" ? ["admin", "moderator", "verifier"].includes(r) : r === "creator"));
  return (
    <div className="pt" data-area={area}>
      <header className="pt-top">
        <a className="pt-brand" href={`/${area}`} aria-label={`${title}, home`}>
          <span className="pt-wm"><Wordmark label="FRAMESETU" className="block h-auto w-full" /></span>
          <b>{title}</b>
        </a>
        <div className="pt-me">
          {/* A full page load on purpose: the website has its own frame and styles. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="pt-site" href="/">
            Website
          </a>
          <span className="pt-who">
            <b>{user.fullName ?? "Signed in"}</b>
            <small>{roles.map((r) => ROLE_LABEL[r] ?? r).join(" · ")}{ends ? ` · until ${ends.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : ""}</small>
          </span>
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
    </div>
  );
}
