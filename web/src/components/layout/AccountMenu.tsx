"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOutAction } from "@/app/[lang]/(site)/sign-in/actions";
import { openNotices } from "@/components/notifications/NoticeCenter";
import { BELL } from "@/components/notifications/NoticeButton";
import { ArrowRightIcon, CameraIcon, UserIcon } from "@/components/ui/icons";
import { initialsOf } from "@/lib/auth/person";
import { announceSessionChange, audienceOf, useSession } from "@/lib/auth/use-session";
import { rememberContact } from "@/lib/contact-memory";

type Labels = {
  signIn: string;
  account: string;
  admin: string;
  creator: string;
  becomeCreator: string;
  application: string;
  signOut: string;
  notifications: string;
  myAccount: string;
  /** Contains {n}. */
  unread: string;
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
 *   customer      account menu  +  Become a creator
 *   applicant     account menu  +  Your application (its state is on that page)
 *   creator       account menu  +  Creator Studio
 *   team          account menu  +  Team console
 *
 * The account menu is the person: their name, notifications, their account and Sign out. A creator's or a team
 * member's working area is the button beside it, so no destination appears twice for them. Nobody chooses a role
 * here: a creator is someone whose application was approved.
 */
export function AccountMenu({
  href,
  labels,
  adminHref,
  creatorHref,
  joinHref,
  accountHref,
}: {
  href: string;
  labels: Labels;
  adminHref: string;
  creatorHref: string;
  /** The application page, or null while creator sign-up is switched off. */
  joinHref: string | null;
  accountHref: string;
}) {
  const { user } = useSession();
  const audience = audienceOf(user);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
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

  const initials = initialsOf(user?.name);
  const unread = user?.unread ?? 0;
  const mine = audience === "team" ? `${adminHref}/account` : accountHref;

  const button = !user ? (
    <Link href={href} className="hdr-signin" data-signin="" aria-label={labels.signIn}>
      {ICON}
      <span className="lbl">{labels.signIn}</span>
    </Link>
  ) : (
    <div className="hdr-acct" ref={root}>
      <button
        ref={trigger}
        type="button"
        className="hdr-signin hdr-signin-on"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={unread > 0 ? `${labels.account}, ${labels.unread.replace("{n}", String(unread))}` : labels.account}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="hdr-avatar" aria-hidden="true">
          {initials || ICON}
          {unread > 0 ? <i /> : null}
        </span>
        <span className="lbl">{user.name ? user.name.split(" ")[0] : user.who}</span>
      </button>
      {open ? (
        <div className="hdr-acct-menu" role="menu">
          <p className="hdr-acct-who">
            <span className="hdr-avatar" aria-hidden="true">
              {initials || ICON}
            </span>
            <b>{user.name ?? user.who}</b>
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openNotices();
            }}
          >
            {BELL}
            {labels.notifications}
            {unread > 0 ? <em>{unread > 9 ? "9+" : unread}</em> : null}
          </button>
          {/* The team's account page lives in the console, which is its own frame: a full load. */}
          <a role="menuitem" href={mine} onClick={() => setOpen(false)}>
            <UserIcon />
            {labels.myAccount}
          </a>
          {audience === "member" && status !== "none" && joinHref ? (
            <Link role="menuitem" href={joinHref} onClick={() => setOpen(false)}>
              <CameraIcon />
              {labels.application}
            </Link>
          ) : null}
          <button
            type="button"
            role="menuitem"
            className="hdr-acct-out"
            onClick={async () => {
              await signOutAction();
              rememberContact(null);
              announceSessionChange();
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
