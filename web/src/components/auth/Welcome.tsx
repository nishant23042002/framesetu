"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import type { SignedInInfo } from "@/app/[lang]/(site)/sign-in/state";
import { saveNameAction } from "@/app/[lang]/(site)/account/actions";
import { BookmarkIcon, CheckIcon, SearchIcon, UserIcon } from "@/components/ui/icons";
import { dayPartInIndia, firstNameOf, initialsOf } from "@/lib/auth/person";
import { announceSessionChange } from "@/lib/auth/use-session";
import { rememberContact } from "@/lib/contact-memory";
import { useShortlist } from "@/lib/shortlist/store";
import { defaultLocale, isLocale, localizedPath } from "@/i18n/config";
import type { SignInLabels } from "./sign-in-labels";

const pathOf = (href: string) => href.split(/[?#]/)[0] ?? href;

/**
 * What a person sees right after signing in (and if they open the sign-in window again): a greeting by name, one
 * line about what is waiting, the one next step that fits them and three shortcuts. Someone new is asked for their
 * name here, so the site never has to call them by a masked number.
 */
export function Welcome({
  labels,
  info,
  goTo,
  lang,
  onSignOut,
}: {
  labels: SignInLabels;
  info: SignedInInfo;
  goTo: string;
  lang: string;
  onSignOut: () => void | Promise<void>;
}) {
  const locale = isLocale(lang) ? lang : defaultLocale;
  const to = (path: string) => localizedPath(locale, path);
  const w = labels.welcomeCard;
  const router = useRouter();
  const saved = useShortlist();
  const [name, setName] = useState(info.name);
  const [part] = useState(() => dayPartInIndia(new Date()));

  // What they gave is kept in this browser so the enquiry form can fill itself in.
  useEffect(() => {
    rememberContact({ phone: info.phone, email: info.email });
    announceSessionChange();
  }, [info.phone, info.email]);

  const team = info.home === "/admin";
  const creator = info.creator === "creator";
  const applicant = info.creator !== "none" && !creator && !team;
  const first = firstNameOf(name);

  const title = team
    ? w.titleTeam
    : info.firstTime && !info.name
      ? w.titleNew
      : first
        ? w.titleBack.replace("{greeting}", w[part]).replace("{name}", first)
        : w.titleBackNoName;

  const line = team
    ? w.lineTeam
    : creator
      ? w.lineCreator
      : info.creator === "submitted"
        ? w.statusSubmitted
        : info.creator === "changes_requested"
          ? w.statusChanges
          : info.creator === "declined"
            ? w.statusDeclined
            : null;

  // The next step first, "Continue" (back to where they were going) always offered.
  const continueLink = { href: goTo, label: team ? labels.openAdmin : labels.continue };
  let primary = continueLink;
  let secondary: { href: string; label: string } | null = null;
  if (creator && !pathOf(goTo).startsWith(to("/creator"))) {
    primary = { href: to("/creator"), label: labels.openCreator };
    secondary = continueLink;
  } else if (applicant && pathOf(goTo) !== to("/join")) {
    primary = { href: to("/join"), label: labels.viewApplication };
    secondary = continueLink;
  }

  return (
    <div className="si-done wc" data-testid="signed-in">
      <span className="wc-avatar" aria-hidden="true">
        {initialsOf(name) || <UserIcon />}
        <i>
          <CheckIcon />
        </i>
      </span>
      <h2 id="si-title" className="si-title" data-autofocus tabIndex={-1}>
        {title}
      </h2>
      {line ? (
        <p className="wc-line" data-state={info.creator}>
          {line}
        </p>
      ) : null}
      <p className="wc-meta">
        {info.verified ? <span className="wc-badge">{info.verified === "phone" ? w.verifiedPhone : w.verifiedEmail}</span> : null}
        <span>{labels.signedInAs.replace("{who}", name ?? info.who)}</span>
      </p>

      {!team && !info.name ? (
        <NameStep
          labels={w}
          onSaved={(fullName) => {
            setName(fullName);
            announceSessionChange();
            router.refresh();
          }}
        />
      ) : null}

      <div className="si-actions">
        <a className="si-btn" href={primary.href}>
          {primary.label}
        </a>
        {secondary ? (
          <a className="si-btn si-btn-quiet" href={secondary.href}>
            {secondary.label}
          </a>
        ) : null}
      </div>

      {team ? null : (
        <nav aria-label={w.quickTitle} className="wc-tiles">
          <a href={to("/account#shortlist")}>
            <BookmarkIcon />
            <b>{w.shortlist}</b>
            <small>{w.shortlistCount.replace("{n}", String(saved.length))}</small>
          </a>
          <a href={to("/account#profile")}>
            <UserIcon />
            <b>{w.account}</b>
            <small>{w.accountNote}</small>
          </a>
          <a href={to("/#creators")}>
            <SearchIcon />
            <b>{w.browse}</b>
            <small>{w.browseNote}</small>
          </a>
        </nav>
      )}

      {/* The team signs out inside the console. */}
      {!team ? (
        <div className="wc-foot">
          {info.creator === "none" ? (
            <a className="si-link" href={to("/join")}>
              {labels.applyCreator}
            </a>
          ) : null}
          <button type="button" className="si-link" onClick={() => void onSignOut()}>
            {labels.signOut}
          </button>
        </div>
      ) : null}
      {info.isDemo ? <p className="wc-demo">{labels.demoNotice}</p> : null}
    </div>
  );
}

function NameStep({ labels, onSaved }: { labels: SignInLabels["welcomeCard"]; onSaved: (fullName: string) => void }) {
  const id = useId();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  if (done) {
    return (
      <p className="wc-named" role="status">
        {labels.nameSaved.replace("{name}", done)}
      </p>
    );
  }
  return (
    <form
      className="wc-name"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(false);
        const result = await saveNameAction(value);
        setBusy(false);
        if (!result.ok) return setError(true);
        setDone(result.firstName);
        onSaved(value.replace(/\s+/g, " ").trim());
      }}
    >
      <div className="si-group">
        <div className="si-cell" data-invalid={error ? "true" : undefined}>
          <label htmlFor={id}>{labels.nameLabel}</label>
          <div>
            <input
              id={id}
              autoComplete="name"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              maxLength={80}
              aria-invalid={error || undefined}
              aria-describedby={`${id}-hint`}
            />
            <button type="submit" disabled={busy || value.trim().length < 2}>
              {busy ? labels.nameSaving : labels.nameSave}
            </button>
          </div>
        </div>
      </div>
      <p id={`${id}-hint`} className={error ? "si-error" : "si-hint"} role={error ? "alert" : undefined}>
        {error ? labels.nameError : labels.nameHint}
      </p>
    </form>
  );
}
