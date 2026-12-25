"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { saveProfileDetailsAction } from "@/app/[lang]/(site)/account/actions";
import { signOutAction } from "@/app/[lang]/(site)/sign-in/actions";
import { announceSessionChange } from "@/lib/auth/use-session";
import { rememberContact } from "@/lib/contact-memory";
import { istDateTime } from "@/lib/dates";
import { markAllNoticesReadAction, markNoticeReadAction } from "@/lib/notice-actions";
import type { Notice } from "@/lib/notifications";
import { MAX_SHORTLIST } from "@/lib/shortlist/logic";
import { removeFromShortlist, useShortlist } from "@/lib/shortlist/store";

export type AccountTab = { id: string; label: string; value: ReactNode; tone?: "ok" | "warn" | "danger" | "new"; panel: ReactNode };

/**
 * The account in four tiles. Each shows where that part stands, so most visits need no tap at all, and tapping one
 * opens it below. A link to "#profile" (and the like) opens that tile too.
 */
export function AccountTabs({ tabs, initial, label }: { tabs: AccountTab[]; initial: string; label: string }) {
  const [active, setActive] = useState(initial);
  const list = useRef<HTMLDivElement>(null);
  const ids = tabs.map((t) => t.id).join(" ");

  useEffect(() => {
    const fromAddress = () => {
      const id = window.location.hash.slice(1);
      if (!ids.split(" ").includes(id)) return false;
      setActive(id);
      return true;
    };
    const first = window.requestAnimationFrame(fromAddress);
    const changed = () => {
      if (fromAddress()) list.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    window.addEventListener("hashchange", changed);
    return () => {
      window.cancelAnimationFrame(first);
      window.removeEventListener("hashchange", changed);
    };
  }, [ids]);

  const choose = (id: string) => {
    setActive(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  // Arrow keys move between the tiles, as in any set of tabs.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.id === active);
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    const to = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : step ? (i + step + tabs.length) % tabs.length : -1;
    if (to < 0) return;
    e.preventDefault();
    choose(tabs[to]!.id);
    list.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus();
  };

  return (
    <>
      <div ref={list} className="ac-tiles" role="tablist" aria-label={label} onKeyDown={onKey} data-count={tabs.length}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`ac-tab-${t.id}`}
            aria-selected={t.id === active}
            aria-controls={`ac-panel-${t.id}`}
            tabIndex={t.id === active ? 0 : -1}
            onClick={() => choose(t.id)}
          >
            <span>{t.label}</span>
            <b data-tone={t.tone}>{t.value}</b>
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} className="ac-panel" role="tabpanel" id={`ac-panel-${t.id}`} aria-labelledby={`ac-tab-${t.id}`} hidden={t.id !== active}>
          {t.panel}
        </div>
      ))}
    </>
  );
}

/** "1 of 3". The shortlist lives in this browser only, so it is counted here and not on the server. */
export function ShortlistValue({ template }: { template: string }) {
  return <>{template.replace("{n}", String(useShortlist().length))}</>;
}

/** The next thing worth doing when nothing else is pressing. */
export function ShortlistNext({ browseHref, labels }: { browseHref: string; labels: { empty: string; emptyCta: string; some: string; someCta: string } }) {
  const n = useShortlist().length;
  return (
    <>
      <p>{n === 0 ? labels.empty : labels.some.replace("{n}", String(n))}</p>
      <a className="ac-btn" href={browseHref}>
        {n === 0 ? labels.emptyCta : labels.someCta}
      </a>
    </>
  );
}

/** The saved creators: three places, filled or waiting. */
export function SavedCreators({ browseHref, labels }: { browseHref: string; labels: { empty: string; browse: string; remove: string; note: string } }) {
  const items = useShortlist();
  return (
    <>
      <p className="ac-meta">{items.length === 0 ? labels.empty : labels.note}</p>
      <ul className="ac-saved">
        {Array.from({ length: MAX_SHORTLIST }, (_, i) => {
          const item = items[i];
          if (item) {
            return (
              <li key={item.id} data-filled="">
                <i style={{ background: item.art }} aria-hidden="true" />
                <b>{item.name}</b>
                <button type="button" onClick={() => removeFromShortlist(item.id)} aria-label={labels.remove.replace("{name}", item.name)}>
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            );
          }
          // One way to add is enough: the first empty place is the link, the others are only outlines.
          return i === items.length ? (
            <li key={`free-${i}`}>
              <a href={browseHref}>{labels.browse}</a>
            </li>
          ) : (
            <li key={`free-${i}`} aria-hidden="true" />
          );
        })}
      </ul>
    </>
  );
}

/** The person's own details. What the database lets a person change about themselves, and nothing more. */
export function ProfileForm({
  name,
  language,
  contactPhone,
  labels,
}: {
  name: string;
  language: string;
  /** null when the account already has a verified mobile number. */
  contactPhone: string | null;
  labels: {
    name: string;
    language: string;
    languageNote: string;
    languages: [string, string][];
    contact: string;
    contactHint: string;
    save: string;
    saving: string;
    saved: string;
    errors: { name: string; phone: string; form: string };
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [changed, setChanged] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; field?: "name" | "phone" | "form" } | null>(null);

  return (
    <form
      className="ac-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const answer = await saveProfileDetailsAction(new FormData(e.currentTarget));
        setBusy(false);
        setResult(answer);
        if (answer.ok) {
          setChanged(false);
          announceSessionChange();
          router.refresh();
        }
      }}
      onChange={() => {
        setChanged(true);
        setResult(null);
      }}
    >
      <label className="ac-field" data-invalid={result?.field === "name" || undefined}>
        <span>{labels.name}</span>
        <input name="fullName" autoComplete="name" defaultValue={name} maxLength={80} aria-invalid={result?.field === "name" || undefined} />
      </label>
      {contactPhone !== null ? (
        <>
          <label className="ac-field" data-invalid={result?.field === "phone" || undefined}>
            <span>{labels.contact}</span>
            <input name="contactPhone" type="tel" inputMode="tel" autoComplete="tel-national" defaultValue={contactPhone} aria-describedby="ac-contact-hint" aria-invalid={result?.field === "phone" || undefined} />
          </label>
          <small id="ac-contact-hint">{labels.contactHint}</small>
        </>
      ) : null}
      <fieldset className="ac-seg">
        <legend>{labels.language}</legend>
        <div>
          {labels.languages.map(([value, text]) => (
            <label key={value}>
              <input type="radio" name="language" value={value} defaultChecked={value === language} />
              <span lang={value}>{text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <small>{labels.languageNote}</small>
      <button type="submit" className="ac-btn" disabled={busy || !changed}>
        {busy ? labels.saving : labels.save}
      </button>
      {result ? (
        <p className={result.ok ? "ac-ok" : "ac-err"} role={result.ok ? "status" : "alert"}>
          {result.ok ? labels.saved : labels.errors[result.field ?? "form"]}
        </p>
      ) : null}
    </form>
  );
}

export function NoticesPreview({ notices, labels }: { notices: Notice[]; labels: { empty: string; markAll: string; new: string } }) {
  const router = useRouter();
  const refresh = () => {
    announceSessionChange();
    router.refresh();
  };
  if (notices.length === 0) return <p className="ac-meta">{labels.empty}</p>;
  return (
    <>
      {notices.some((n) => n.unread) ? (
        <button
          type="button"
          className="nc-all"
          onClick={async () => {
            await markAllNoticesReadAction();
            refresh();
          }}
        >
          {labels.markAll}
        </button>
      ) : null}
      <ul className="nc-list">
        {notices.map((n) => (
          <li key={n.id} data-unread={n.unread ? "" : undefined}>
            <a
              href={n.href}
              onClick={async (e) => {
                if (!n.unread || e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                await markNoticeReadAction(n.id);
                // A full load on purpose: the website and the consoles are different frames.
                window.location.assign(n.href);
              }}
            >
              <b>
                {n.title}
                {n.unread ? <em>{labels.new}</em> : null}
              </b>
              <span>{n.body}</span>
              <time dateTime={n.at}>{istDateTime(n.at)}</time>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

export function AccountSignOut({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="ac-out"
      onClick={async () => {
        await signOutAction();
        rememberContact(null);
        announceSessionChange();
        // A full reload on purpose: nothing from the signed-in page stays behind.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
      }}
    >
      {label}
    </button>
  );
}
