"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { devApplicantAction, devInboxAction, type DevApplicant, type DevMessage } from "./actions";
import "@/styles/devtools.css";

/** applicant: the test account is made (or put back into that state) before signing in as it. */
export type DevAccount = { label: string; number: string; team?: boolean; applicant?: DevApplicant };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const digits = (v: string) => v.replace(/\D/g, "").slice(-10);

async function waitFor<T>(get: () => T | null | undefined, ms = 4000): Promise<T | null> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = get();
    if (v) return v;
    await sleep(80);
  }
  return null;
}

/** Sets a field the way a person typing would, so React notices (it ignores a plain `.value =` on its own fields). */
function typeInto(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

const q = <T extends Element>(selector: string) => document.querySelector<T>(selector);
const signedInShown = () => Boolean(q("[data-testid='signed-in']"));
const button = (form: HTMLFormElement, intent: string) =>
  form.querySelector<HTMLButtonElement>(`button[name="intent"][value="${intent}"]`);

/**
 * Development and staging only. The real site texts a code to the person's phone; here nothing is sent, so this
 * panel plays the part of the phone: the "text message" arrives in it, and one tap enters the code in the real
 * sign-in form. The forms themselves carry nothing extra, so they behave exactly as they will in production. It
 * also fills in test numbers and, on the application, sample answers. It does not exist on the real site.
 */
export function DevTools({ accounts }: { accounts: DevAccount[] }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<DevMessage[]>([]);
  const [fresh, setFresh] = useState<string | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [onTeamPage, setOnTeamPage] = useState(false);
  const [hasApply, setHasApply] = useState(false);
  const [working, setWorking] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const known = useRef<Set<string> | null>(null);
  const wasSignedIn = useRef(false);

  const refresh = useCallback(async () => {
    const all = await devInboxAction().catch(() => null);
    if (!all) return [];
    // A code works for 5 minutes: older ones are dead and only add noise.
    const list = all.filter((m) => Date.now() - m.at < 6 * 60 * 1000);
    setMessages(list);
    if (known.current === null) {
      // The first look only learns what is already there: old codes are not news.
      known.current = new Set(list.map((m) => m.id));
    } else {
      const added = list.find((m) => !known.current!.has(m.id));
      list.forEach((m) => known.current!.add(m.id));
      // Only a message that has just arrived pops the helper open, like a text message arriving on a phone.
      if (added && Date.now() - added.at < 20_000 && !signedInShown()) {
        setFresh(added.id);
        setOpen(true);
      }
    }
    return list;
  }, []);

  // Look for new "messages" every couple of seconds while the tab is showing.
  useEffect(() => {
    let live = true;
    const loop = async () => {
      while (live) {
        if (document.visibilityState === "visible") await refresh();
        await sleep(1800);
      }
    };
    void loop();
    return () => {
      live = false;
    };
  }, [refresh]);

  // The sign-in window is a modal <dialog>: everything outside it is switched off while it is open, so the panel
  // moves inside it then, and back to the page afterwards.
  useEffect(() => {
    const place = () => {
      setHost(q<HTMLElement>("dialog.si[open], dialog.pt-dialog[open]") ?? document.body);
      setOnTeamPage(window.location.pathname.startsWith("/admin"));
      setHasApply(Boolean(q("[data-apply-form]")));
      // Once the code has done its job the panel gets out of the way, so it never covers the welcome on a phone.
      const signedIn = signedInShown();
      if (signedIn && !wasSignedIn.current) setOpen(false);
      wasSignedIn.current = signedIn;
    };
    place();
    const watch = new MutationObserver(place);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
    window.addEventListener("popstate", place);
    return () => {
      watch.disconnect();
      window.removeEventListener("popstate", place);
    };
  }, []);

  const say = useCallback((text: string) => {
    setNote(text);
    window.setTimeout(() => setNote((n) => (n === text ? null : n)), 3500);
  }, []);

  /** Types a code into the sign-in form's code boxes and lets the form send it, as it does for a person. */
  const enterCode = useCallback(
    async (code: string) => {
      // The console's "confirm it is you" window sends the code as soon as all six digits are in.
      const again = q<HTMLInputElement>("input#reauth-code");
      if (again) {
        typeInto(again, code);
        setFresh(null);
        return;
      }
      const input = await waitFor(() => q<HTMLInputElement>("input#code"), 2500);
      if (!input?.form) return say("Ask for a code in the sign-in form first.");
      // A full code is sent by the form itself.
      typeInto(input, code);
      setFresh(null);
    },
    [say],
  );

  /** Opens the sign-in (if needed), types a test number, asks for the code and enters it when it "arrives". */
  const signInAs = useCallback(
    async (a: DevAccount) => {
      setWorking(a.label);
      try {
        if (a.applicant && !(await devApplicantAction(a.applicant))) return say("Could not prepare that test account.");
        let phone = q<HTMLInputElement>("input#phone");
        if (!phone) {
          const form = q<HTMLFormElement>("form.si-form");
          const back = form ? button(form, "back") : null;
          if (back) back.click();
          else if (q("[data-testid='signed-in']")) return say("Already signed in. Sign out first.");
          else window.dispatchEvent(new Event("framesetu:signin"));
          phone = await waitFor(() => q<HTMLInputElement>("input#phone"));
        }
        if (!phone?.form) return say("Could not find the sign-in form.");
        typeInto(phone, a.number);
        const since = Date.now() - 2000;
        const send = button(phone.form, "send");
        if (!send) return say("Could not find the Get code button.");
        phone.form.requestSubmit(send);
        let code: string | null = null;
        const end = Date.now() + 9000;
        while (!code && Date.now() < end) {
          await sleep(450);
          const list = await refresh();
          code = list.find((m) => digits(m.to) === digits(a.number) && m.at >= since)?.code ?? null;
        }
        if (!code) return say("No code arrived. Is the local database running?");
        await enterCode(code);
      } finally {
        setWorking(null);
      }
    },
    [enterCode, refresh, say],
  );

  if (!host) return null;
  const shown = accounts.filter((a) => !a.team || onTeamPage);
  const time = (at: number) => new Date(at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

  return createPortal(
    <aside className="dt" data-open={open ? "" : undefined} aria-label="Development helper">
      {open ? (
        <div className="dt-card">
          <header>
            <b>Development helper</b>
            <button type="button" className="dt-x" onClick={() => setOpen(false)} aria-label="Close the development helper">
              ×
            </button>
          </header>
          <p className="dt-sub">Not part of the real site. It plays the part of your phone.</p>

          <h3>Text messages</h3>
          {messages.length === 0 ? (
            <p className="dt-empty">None yet. Ask for a code and it arrives here, like a text message.</p>
          ) : (
            <ul className="dt-msgs">
              {messages.slice(0, 3).map((m) => (
                <li key={m.id} data-fresh={m.id === fresh ? "" : undefined}>
                  <small>
                    {m.channel === "email" ? "Email" : "SMS"} to {m.to} · {time(m.at)}
                  </small>
                  <div>
                    <b>{m.code}</b>
                    <span>is your FRAMESETU code</span>
                  </div>
                  <div className="dt-row">
                    <button type="button" onClick={() => void enterCode(m.code)}>
                      Enter code
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(m.code);
                        say("Copied.");
                      }}
                    >
                      Copy
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <h3>Test accounts</h3>
          <div className="dt-row dt-wrap">
            {shown.map((a) => (
              <button key={a.label} type="button" disabled={working !== null} onClick={() => void signInAs(a)}>
                {working === a.label ? "Signing in…" : a.label}
              </button>
            ))}
          </div>

          {hasApply ? (
            <>
              <h3>Application</h3>
              <div className="dt-row">
                <button type="button" onClick={() => window.dispatchEvent(new Event("framesetu:dev-fill"))}>
                  Fill with sample answers
                </button>
              </div>
            </>
          ) : null}
          <p className="dt-note" role="status" aria-live="polite">
            {note}
          </p>
        </div>
      ) : (
        <button type="button" className="dt-pill" onClick={() => setOpen(true)} data-fresh={fresh ? "" : undefined}>
          <i aria-hidden="true" />
          Dev
        </button>
      )}
    </aside>,
    host,
  );
}
