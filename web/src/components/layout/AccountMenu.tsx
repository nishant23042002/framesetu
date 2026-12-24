"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOutAction } from "@/app/[lang]/(site)/sign-in/actions";
import { ArrowRightIcon } from "@/components/ui/icons";
import { audienceOf, useSession } from "@/lib/auth/use-session";

type Labels = {
  signIn: string;
  account: string;
  admin: string;
  creator: string;
  becomeCreator: string;
  application: string;
  signOut: string;
  /** The header's call to action for people who are not creators yet. */
  join: string;
};

const ICON = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="12" cy="8.2" r="3.6" />
    <path d="M4.8 20c.6-3.6 3.6-5.6 7.2-5.6s6.6 2 7.2 5.6" />
  </svg>
);

/**
 * The header's person button and its one call to action. Everyone first sees "Sign in" and "Join as a Creator" (so the
 * server page is the same for all and can be cached). Once the browser knows who is signed in:
 *
 *   visitor       Sign in  +  Join as a Creator
 *   customer      account menu (name, Sign out)  +  Become a creator
 *   applicant     account menu                   +  Your application (its state is on that page)
 *   creator       one button: Creator Studio   (no account menu: signing out is inside the studio)
 *   team          one button: Team console     (the same)
 *
 * Every destination appears once. Nobody chooses a role here: a creator is someone whose application was approved.
 */
export function AccountMenu({
  href,
  labels,
  adminHref,
  creatorHref,
  joinHref,
}: {
  href: string;
  labels: Labels;
  adminHref: string;
  creatorHref: string;
  /** The application page, or null while creator sign-up is switched off. */
  joinHref: string | null;
}) {
  const { user } = useSession();
  const audience = audienceOf(user);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const status = user?.creator ?? "none";
  let cta: { href: string; label: string; plain: boolean } | null = null;
  if (audience === "team") cta = { href: adminHref, label: labels.admin, plain: true };
  else if (audience === "creator") cta = { href: creatorHref, label: labels.creator, plain: true };
  else if (joinHref) {
    cta = { href: joinHref, label: audience === "member" ? (status === "none" ? labels.becomeCreator : labels.application) : labels.join, plain: false };
  }

  // A creator or a team member has no account button on the public site: their own area has their name and Sign out.
  const button =
    audience === "creator" || audience === "team" ? null : !user ? (
      <Link href={href} className="hdr-signin" data-signin="" aria-label={labels.signIn}>
        {ICON}
        <span className="lbl">{labels.signIn}</span>
      </Link>
    ) : (
      <div className="hdr-acct" ref={root}>
        <button type="button" className="hdr-signin hdr-signin-on" aria-expanded={open} aria-haspopup="menu" aria-label={labels.account} onClick={() => setOpen((v) => !v)}>
          {ICON}
          <span className="lbl">{user.who.split(" ")[0]}</span>
        </button>
        {open ? (
          <div className="hdr-acct-menu" role="menu">
            <p>{user.who}</p>
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                await signOutAction();
                // A full reload on purpose: nothing from the signed-in page stays behind.
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                window.location.assign("/");
              }}
            >
              {labels.signOut}
            </button>
          </div>
        ) : null}
      </div>
    );

  return (
    <>
      {button}
      {cta ? (
        cta.plain ? (
          <a href={cta.href} className="hdr-cta">
            <span className="lbl">{cta.label}</span>
            <span className="arr" aria-hidden="true">
              <ArrowRightIcon width={16} height={16} strokeWidth={1.7} />
            </span>
          </a>
        ) : (
          <Link href={cta.href} className="hdr-cta">
            <span className="lbl">{cta.label}</span>
            <span className="arr" aria-hidden="true">
              <ArrowRightIcon width={16} height={16} strokeWidth={1.7} />
            </span>
          </Link>
        )
      ) : null}
    </>
  );
}
