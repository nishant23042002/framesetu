"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { currentUserAction, signInAction, signOutAction } from "@/app/[lang]/(site)/sign-in/actions";
import {
  initialSignInState,
  type SignInChannel,
  type SignInState,
  type SignedInInfo,
} from "@/app/[lang]/(site)/sign-in/state";
import { ArrowRightIcon, CheckIcon, CloseIcon } from "@/components/ui/icons";
import { safeNextPath } from "@/lib/auth/next-path";
import { rememberContact } from "@/lib/contact-memory";
import { defaultLocale, isLocale, localizedPath } from "@/i18n/config";
import { destinationAfterSignIn, type Portal } from "@/lib/auth/role-home";
import type { SignInLabels } from "./sign-in-labels";

type Context = { next: string; reauth: boolean };

const CLOSE_MS = 240;

/** True for "/sign-in" and "/mr/sign-in": any language prefix is allowed. */
const isSignInPath = (pathname: string) => /^(\/[a-z]{2})?\/sign-in\/?$/.test(pathname);

/**
 * Sign in, as a modal. It opens (a) when any link to /sign-in is clicked, (b) when the address has
 * ?signin=1 (the old /sign-in page and the "please sign in" redirects send people there, with ?next= for
 * where to go afterwards and &reauth=1 when a fresh code is needed), and (c) on the event
 * "framesetu:signin". It is a real <dialog>, so the page behind it is inert, Escape closes it and focus
 * returns to the link that opened it. It is the one sign-in for everyone who is not on the team: a customer, an
 * applicant and a creator all sign in the same way (a creator is simply someone whose application was approved).
 * Nobody picks a role here. The FRAMESETU team has its own, unlinked page.
 */
export function SignInModal({
  labels,
  lang,
  channels,
}: {
  labels: SignInLabels;
  lang: string;
  channels: { phone: boolean; email: boolean };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState<Context | null>(null);
  const [closing, setClosing] = useState(false);
  const [round, setRound] = useState(0);
  const ctx = opened;
  const open = ctx !== null;

  const here = useCallback(
    () => safeNextPath(`${window.location.pathname}${window.location.search}`, "/"),
    [],
  );

  // Links to /sign-in open the modal where the person is, instead of leaving the page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== window.location.origin) return;
      if (!isSignInPath(a.pathname)) return;
      e.preventDefault();
      const query = new URL(a.href).searchParams;
      const next = query.get("next");
      setClosing(false);
      setRound((r) => r + 1);
      setOpened({
        next: safeNextPath(next, isSignInPath(window.location.pathname) ? "/" : here()),
        reauth: query.get("reauth") === "1",
      });
    };
    const onEvent = () => {
      setClosing(false);
      setRound((r) => r + 1);
      setOpened({ next: here(), reauth: false });
    };
    // In the capture phase: it runs before the framework's own link handling, which would otherwise navigate.
    document.addEventListener("click", onClick, true);
    window.addEventListener("framesetu:signin", onEvent);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("framesetu:signin", onEvent);
    };
  }, [here]);

  // ?signin=1 in the address opens it. Read once the page is live (and on back/forward), straight from the
  // address bar: reading it through the router would let a server answer swap the whole modal for its
  // loading state and wipe what the person has typed.
  useEffect(() => {
    const read = () => {
      const q = new URLSearchParams(window.location.search);
      if (q.get("signin") !== "1") return;
      setClosing(false);
      setOpened((cur) => cur ?? { next: safeNextPath(q.get("next"), "/"), reauth: q.get("reauth") === "1" });
    };
    const id = window.requestAnimationFrame(read);
    window.addEventListener("popstate", read);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("popstate", read);
    };
  }, []);

  // Show and hide the real dialog, and keep the page behind it from scrolling.
  useEffect(() => {
    const el = dialog.current;
    if (!open) {
      document.documentElement.classList.remove("scroll-locked");
      return;
    }
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      document.documentElement.classList.add("scroll-locked");
      requestAnimationFrame(() => el.querySelector<HTMLElement>("[data-autofocus]")?.focus());
    }
  }, [open, round]);
  useEffect(() => () => document.documentElement.classList.remove("scroll-locked"), []);

  // A phone keyboard covers the bottom of the page without resizing it, which hid the sheet. While the modal
  // is open, fit it to the part of the screen that is really visible (the visual viewport), compact it when
  // the keyboard is up, and keep the field being typed in on screen.
  useEffect(() => {
    const el = dialog.current;
    const vv = window.visualViewport;
    if (!open || !el || !vv) return;
    const fit = () => {
      el.style.setProperty("--si-h", `${vv.height}px`);
      el.style.setProperty("--si-top", `${vv.offsetTop}px`);
      const keyboard = vv.height < window.innerHeight * 0.78;
      if (keyboard) el.setAttribute("data-kb", "");
      else el.removeAttribute("data-kb");
    };
    const reveal = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && t.matches("input, textarea")) {
        window.setTimeout(() => t.scrollIntoView({ block: "center", behavior: "smooth" }), 320);
      }
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    el.addEventListener("focusin", reveal);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
      el.removeEventListener("focusin", reveal);
    };
  }, [open, round]);

  const requestClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      setOpened(null);
      setClosing(false);
      // Take ?signin=1 (and its friends) out of the address, without adding a history entry.
      const url = new URL(window.location.href);
      if (url.searchParams.has("signin")) {
        for (const k of ["signin", "next", "reauth"]) url.searchParams.delete(k);
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
    }, CLOSE_MS);
  }, [closing]);

  // Nothing is drawn while it is closed, so the page carries no empty dialog.
  if (!ctx) return null;
  return (
    <dialog
      ref={dialog}
      className="si"
      data-lenis-prevent=""
      data-closing={closing ? "true" : undefined}
      aria-labelledby="si-title"
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      {ctx ? (
        <div className="si-card">
          <aside className="si-side" aria-hidden="true">
            <span className="si-orb si-orb-a" />
            <span className="si-orb si-orb-b" />
            <span className="si-brand">FRAMESETU</span>
            <div className="si-side-text">
              <p className="si-welcome">{labels.welcome}</p>
              <p className="si-side-lead">{labels.panelLead}</p>
              <ul>
                {labels.points.map((p) => (
                  <li key={p}>
                    <span>
                      <CheckIcon />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <div className="si-main">
            <button type="button" className="si-x" aria-label={labels.close} onClick={requestClose}>
              <CloseIcon />
            </button>
            <Body
              key={round}
              labels={labels}
              lang={lang}
              channels={channels}
              ctx={ctx}
            />
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

function Body({
  labels,
  lang,
  channels,
  ctx,
}: {
  labels: SignInLabels;
  lang: string;
  channels: { phone: boolean; email: boolean };
  ctx: Context;
}) {
  const [user, setUser] = useState<SignedInInfo | null>(null);
  const [formKey, setFormKey] = useState(0);

  // Already signed in? Say so (unless a fresh code was asked for).
  useEffect(() => {
    if (ctx.reauth) return;
    let live = true;
    currentUserAction()
      .then((u) => live && setUser(u))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [ctx.reauth]);

  if (user) {
    return (
      <SignedIn
        labels={labels}
        info={user}
        goTo={destinationAfterSignIn(user.roles, ctx.next === "/sign-in" ? "/" : ctx.next)}
        lang={lang}
        onSignOut={async () => {
          await signOutAction();
          rememberContact(null);
          window.dispatchEvent(new Event("framesetu:session"));
          setUser(null);
          setFormKey((k) => k + 1);
        }}
      />
    );
  }

  return (
    <>
      <Form key={formKey} labels={labels} lang={lang} channels={channels} ctx={ctx} portal="public" />
    </>
  );
}

function SignedIn({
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
  const creatorHref = localizedPath(locale, "/creator");
  const joinHref = localizedPath(locale, "/join");
  // What they gave is kept in this browser so the enquiry form can fill itself in.
  useEffect(() => {
    rememberContact({ phone: info.phone, email: info.email });
    window.dispatchEvent(new Event("framesetu:session"));
  }, [info]);
  return (
    <div className="si-done" data-testid="signed-in">
      <span className="si-check" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h2 id="si-title" className="si-title" data-autofocus tabIndex={-1}>
        {labels.successTitle}
      </h2>
      <p className="si-lead">{labels.signedInAs.replace("{who}", info.who)}</p>
      <p className="si-lead si-roles">{labels.roles.replace("{roles}", info.roles.join(", "))}</p>
      {info.isDemo ? <p className="si-note">{labels.demoNotice}</p> : null}
      <div className="si-actions">
        <a className="si-btn" href={goTo}>
          {info.home === "/admin" ? labels.openAdmin : labels.continue}
          <ArrowRightIcon aria-hidden="true" />
        </a>
        {info.creator === "creator" ? (
          <a className="si-link" href={creatorHref}>
            {labels.openCreator}
          </a>
        ) : info.creator === "none" && info.home !== "/admin" ? (
          <a className="si-link" href={joinHref}>
            {labels.applyCreator}
          </a>
        ) : info.creator !== "none" && info.home !== "/admin" ? (
          <a className="si-link" href={joinHref}>
            {labels.viewApplication}
          </a>
        ) : null}
        {/* A creator signs out inside their Creator Studio, and the team inside the console: one place each. */}
        {info.creator !== "creator" && info.home !== "/admin" ? (
          <button type="button" className="si-link" onClick={() => void onSignOut()}>
            {labels.signOut}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** The sign-in form itself, used by the public window and by the staff and creator pages. */
export function SignInForm({ portal, ...rest }: { labels: SignInLabels; lang: string; channels: { phone: boolean; email: boolean }; ctx: Context; portal: Portal; title?: string; lead?: string }) {
  return <Form {...rest} portal={portal} redirectOnDone={portal !== "public"} />;
}

function Form({
  labels,
  lang,
  channels,
  ctx,
  portal,
  redirectOnDone = false,
  title,
  lead,
}: {
  labels: SignInLabels;
  lang: string;
  channels: { phone: boolean; email: boolean };
  ctx: Context;
  portal: Portal;
  /** The team's page opens the console as soon as the code is right, instead of showing the "You are in" view. */
  redirectOnDone?: boolean;
  title?: string;
  lead?: string;
}) {
  const [initialState] = useState<SignInState>(() => ({
    ...initialSignInState,
    channel: channels.phone ? "phone" : "email",
    goTo: ctx.next,
  }));
  const [state, action, pending] = useActionState(signInAction, initialState);
  // What was typed is tied to the server's last answer: a new answer (a refused code, a new code sent) starts empty.
  const [typed, setTyped] = useState({ tick: 0, value: "" });
  const [now, setNow] = useState<number | null>(null);
  const code = typed.tick === state.tick ? typed.value : "";
  const codeRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);

  const codeStep = state.step === "code";
  const channel: SignInChannel = state.channel;
  const error = state.error ? labels.errors[state.error] : null;
  const phoneError = state.error === "phoneEmpty" || state.error === "phoneInvalid" ? error : null;
  const emailError = state.error === "emailInvalid" ? error : null;
  const target = state.maskedTarget;

  // A one-second clock for the resend countdown, only while a code is waiting.
  useEffect(() => {
    if (!codeStep) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [codeStep, state.sentCount]);

  const lastState = useRef(initialState);
  useEffect(() => {
    if (state === lastState.current) return;
    lastState.current = state;
    if (state.step === "code") codeRef.current?.focus();
    else if (state.step === "ask") firstRef.current?.focus();
  }, [state]);

  const secondsLeft = now === null ? 0 : Math.max(0, Math.ceil((state.resendAt - now) / 1000));

  if (state.step === "done" && state.signedIn && redirectOnDone) {
    // A full page load, so the server sees the new session cookie from the first request.
    return <OpenNext goTo={state.goTo} label={labels.successTitle} />;
  }
  if (state.step === "done" && state.signedIn) {
    return (
      <SignedIn
        labels={labels}
        info={state.signedIn}
        goTo={state.goTo}
        lang={lang}
        onSignOut={async () => {
          await signOutAction();
          rememberContact(null);
          // A full reload on purpose: it clears every client-side trace of the old session.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign(`${window.location.pathname}?signin=1`);
        }}
      />
    );
  }

  return (
    <form ref={formRef} action={action} className="si-form" noValidate>
      <input type="hidden" name="next" value={ctx.next} />
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="portal" value={portal} />
      <input type="hidden" name="channel" value={channel} />
      {codeStep ? (
        <>
          <input type="hidden" name="phone" value={state.phone} />
          <input type="hidden" name="email" value={state.email} />
        </>
      ) : null}
      {/* A trap for form-filling bots: people never see or fill it. */}
      <div aria-hidden="true" className="si-trap">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="si-steps" aria-hidden="true">
        <i className="on" />
        <i className={codeStep ? "on" : ""} />
      </div>
      <p className="si-eyebrow">{labels.stepOf.replace("{n}", codeStep ? "2" : "1")}</p>
      <h2 id="si-title" className="si-title">
        {title ?? labels.title}
      </h2>
      <p className="si-lead">{lead ?? labels.lead}</p>
      {ctx.reauth ? (
        <p role="status" className="si-note si-reauth">
          {labels.reauthNotice}
        </p>
      ) : null}

      {codeStep ? (
        <div className="si-step" key="code">
          <input type="hidden" name="target" value={state.target} />
          <div className="si-field">
            <label htmlFor="code">{labels.codeLabel}</label>
            <div className="si-code" data-invalid={error ? "true" : undefined}>
              <div className="si-boxes" key={state.tick} aria-hidden="true">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <span key={i} className={i === code.length ? "on" : code[i] ? "has" : ""}>
                    {code[i] ?? ""}
                  </span>
                ))}
              </div>
              <input
                ref={codeRef}
                data-autofocus
                id="code"
                name="code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(e) =>
                  setTyped({ tick: state.tick, value: e.target.value.replace(/\D/g, "").slice(0, 6) })
                }
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "sign-in-error code-hint" : "code-hint"}
              />
            </div>
            <p id="code-hint" className="si-hint">
              {labels.codeHint.replace("{target}", target)}
            </p>
            {error ? (
              <p id="sign-in-error" role="alert" className="si-error">
                {error}
              </p>
            ) : null}
          </div>

          <button type="submit" name="intent" value="verify" disabled={pending} className="si-btn">
            {pending ? labels.verifying : labels.verify}
            <ArrowRightIcon aria-hidden="true" />
          </button>

          <div className="si-links">
            <button
              type="submit"
              name="intent"
              value="send"
              formNoValidate
              disabled={pending || secondsLeft > 0}
              className="si-link"
            >
              {secondsLeft > 0 ? labels.resendIn.replace("{seconds}", String(secondsLeft)) : labels.resend}
            </button>
            <button type="submit" name="intent" value="back" formNoValidate className="si-link">
              {labels.changePhone}
            </button>
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {state.sentCount > 0 ? labels.codeSent.replace("{target}", target) : ""}
            {secondsLeft === 0 && now !== null ? ` ${labels.resendReady}` : ""}
          </p>
        </div>
      ) : (
        <div className="si-step" key="ask">
          <div className="si-field">
            <label htmlFor="phone">{labels.phoneLabel}</label>
            <div className="si-phone" data-invalid={phoneError ? "true" : undefined}>
              <span aria-hidden="true">{labels.phonePrefix}</span>
              <input
                ref={firstRef}
                data-autofocus
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                defaultValue={state.phone}
                required
                aria-invalid={phoneError ? true : undefined}
                aria-describedby={phoneError ? "sign-in-error phone-hint" : "phone-hint"}
              />
            </div>
            <p id="phone-hint" className="si-hint">
              {channels.phone ? labels.phoneHint : labels.phoneHintEmail}
            </p>
            {phoneError ? (
              <p id="sign-in-error" role="alert" className="si-error">
                {error}
              </p>
            ) : null}
          </div>

          {/* The optional email is for enquiries: not asked on the team's page (unless the code must go to it). */}
          {portal === "public" || !channels.phone ? (
          <div className="si-field">
            <label htmlFor="email">{channels.phone ? labels.emailOptLabel : labels.emailLabel}</label>
            <input
              className="si-in"
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              defaultValue={state.email}
              required={!channels.phone}
              data-invalid={emailError ? "true" : undefined}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "sign-in-error email-hint" : "email-hint"}
            />
            <p id="email-hint" className="si-hint">
              {channels.phone ? labels.emailOptHint : labels.emailHint}
            </p>
            {emailError ? (
              <p id="sign-in-error" role="alert" className="si-error">
                {error}
              </p>
            ) : null}
          </div>
          ) : null}

          <button type="submit" name="intent" value="send" disabled={pending} className="si-btn">
            {pending ? labels.sending : labels.sendCode}
            <ArrowRightIcon aria-hidden="true" />
          </button>
          {error && !phoneError && !emailError ? (
            <p id="sign-in-error" role="alert" className="si-error">
              {error}
            </p>
          ) : null}
        </div>
      )}
    </form>
  );
}

function OpenNext({ goTo, label }: { goTo: string; label: string }) {
  useEffect(() => {
    window.location.assign(goTo);
  }, [goTo]);
  return (
    <div className="si-done" role="status">
      <h2 id="si-title" className="si-title">{label}</h2>
    </div>
  );
}
