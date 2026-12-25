"use client";

import { useActionState, useEffect, useRef, useState, type CSSProperties } from "react";
import { signInAction, signOutAction } from "@/app/[lang]/(site)/sign-in/actions";
import { initialSignInState, type SignInChannel, type SignInState } from "@/app/[lang]/(site)/sign-in/state";
import { rememberContact } from "@/lib/contact-memory";
import { OTP_RULES } from "@/lib/otp/rules";
import type { Portal } from "@/lib/auth/role-home";
import type { SignInLabels } from "./sign-in-labels";
import { Welcome } from "./Welcome";
import "@/styles/signin.css";

export type SignInContext = { next: string; reauth: boolean };

type StepsProps = {
  labels: SignInLabels;
  lang: string;
  channels: { phone: boolean; email: boolean };
  ctx: SignInContext;
  portal: Portal;
  /** The team's page opens the console as soon as the code is right, instead of showing the welcome view. */
  redirectOnDone?: boolean;
  title?: string;
  lead?: string;
};

/** The sign-in form for the team's own page: the same two steps, on a page instead of in the window. */
export function SignInForm(props: Omit<StepsProps, "redirectOnDone">) {
  return <SignInSteps {...props} redirectOnDone={props.portal !== "public"} />;
}

/** How far along a step is, for the line at the foot of its button. */
const filled = (share: number) => ({ "--fill": share }) as CSSProperties;

/**
 * Two steps: where to send the code, then the code. The line on the button grows as each is typed, and the code
 * is checked by itself as soon as the last digit is in.
 */
export function SignInSteps({ labels, lang, channels, ctx, portal, redirectOnDone = false, title, lead }: StepsProps) {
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
  // What has been typed on the first step, to show how complete it is. The fields themselves stay plain fields.
  const [phoneTyped, setPhoneTyped] = useState<string | null>(null);
  const [emailTyped, setEmailTyped] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const verifyRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const sentItself = useRef("");

  const codeStep = state.step === "code";
  const channel: SignInChannel = state.channel;
  const error = state.error ? labels.errors[state.error] : null;
  const phoneError = state.error === "phoneEmpty" || state.error === "phoneInvalid" ? error : null;
  const emailError = state.error === "emailInvalid" ? error : null;
  const target = state.maskedTarget;
  const phoneDigits = (phoneTyped ?? state.phone).replace(/\D/g, "").length;
  const emailValue = emailTyped ?? state.email;
  const phoneReady = phoneDigits >= 10;
  const emailReady = /^\S+@\S+\.\S{2,}$/.test(emailValue.trim());
  const share = channel === "phone" ? Math.min(phoneDigits, 10) / 10 : emailReady ? 1 : Math.min(emailValue.length, 12) / 24;

  // A full code is sent straight away, once: pasting it or the phone filling it in is enough.
  useEffect(() => {
    if (!codeStep || pending || code.length !== OTP_RULES.length) return;
    const key = `${state.tick}:${code}`;
    if (sentItself.current === key) return;
    sentItself.current = key;
    formRef.current?.requestSubmit(verifyRef.current);
  }, [codeStep, pending, code, state.tick]);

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

  const toApplication = /^(\/[a-z]{2})?\/join(\?|$)/.test(ctx.next) && state.signedIn?.creator !== "creator";
  if (state.step === "done" && state.signedIn && (redirectOnDone || toApplication)) {
    // A full page load, so the server sees the new session cookie from the first request.
    return <OpenNext goTo={state.goTo} label={labels.successTitle} />;
  }
  if (state.step === "done" && state.signedIn) {
    return (
      <Welcome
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

      <h2 id="si-title" className="si-title">
        {codeStep ? labels.codeTitle : (title ?? labels.title)}
      </h2>
      <p className="si-lead" id={codeStep ? "code-hint" : undefined}>
        {codeStep ? labels.codeHint.replace("{target}", target) : (lead ?? (channels.phone ? labels.lead : labels.leadEmail))}
      </p>
      {ctx.reauth ? (
        <p role="status" className="si-note">
          {labels.reauthNotice}
        </p>
      ) : null}

      {codeStep ? (
        <div className="si-step" key="code">
          <input type="hidden" name="target" value={state.target} />
          <div>
            <label htmlFor="code" className="sr-only">
              {labels.codeLabel}
            </label>
            {/* Red only until they start again: the message below stays. */}
            <div className="si-code" data-invalid={error && code.length === 0 ? "true" : undefined}>
              <div className="si-boxes" key={state.tick} aria-hidden="true">
                {Array.from({ length: OTP_RULES.length }, (_, i) => (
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
                maxLength={OTP_RULES.length}
                required
                value={code}
                onChange={(e) =>
                  setTyped({ tick: state.tick, value: e.target.value.replace(/\D/g, "").slice(0, OTP_RULES.length) })
                }
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "sign-in-error code-hint" : "code-hint"}
              />
            </div>
          </div>
          {error ? (
            <p id="sign-in-error" role="alert" className="si-error">
              {error}
            </p>
          ) : null}

          <button
            ref={verifyRef}
            type="submit"
            name="intent"
            value="verify"
            disabled={pending}
            className="si-btn"
            style={filled(code.length / OTP_RULES.length)}
          >
            {pending ? <span className="si-spin" aria-hidden="true" /> : null}
            {pending ? labels.verifying : labels.verify}
          </button>

          <div className="si-links">
            <button type="submit" name="intent" value="send" formNoValidate disabled={pending || secondsLeft > 0} className="si-link">
              {secondsLeft > 0 ? labels.resendIn.replace("{seconds}", String(secondsLeft)) : labels.resend}
            </button>
            <button type="submit" name="intent" value="back" formNoValidate className="si-link">
              {channel === "phone" ? labels.changePhone : labels.changeEmail}
            </button>
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {state.sentCount > 0 ? labels.codeSent.replace("{target}", target) : ""}
            {secondsLeft === 0 && now !== null ? ` ${labels.resendReady}` : ""}
          </p>
        </div>
      ) : (
        <div className="si-step" key="ask">
          {channels.phone ? null : <p className="si-note">{labels.emailPrimaryHint}</p>}
          {/* The two fields sit in one box, the one the code goes to on top. */}
          <div className="si-group">
            {(channels.phone ? (["phone", "email"] as const) : (["email", "phone"] as const)).map((field, order) =>
              field === "phone" ? (
                <div className="si-cell" key="phone" data-ok={phoneReady ? "" : undefined} data-invalid={phoneError ? "true" : undefined}>
                  <label htmlFor="phone">{channels.phone ? labels.phoneLabel : labels.mobileOptLabel}</label>
                  <div>
                    <span aria-hidden="true">{labels.phonePrefix}</span>
                    <input
                      ref={order === 0 ? firstRef : undefined}
                      data-autofocus={order === 0 ? true : undefined}
                      id="phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      defaultValue={state.phone}
                      onChange={(e) => setPhoneTyped(e.target.value)}
                      required={channels.phone}
                      aria-invalid={phoneError ? true : undefined}
                      aria-describedby={phoneError ? "sign-in-error" : channels.phone ? undefined : "phone-hint"}
                    />
                  </div>
                </div>
              ) : portal === "public" || !channels.phone ? (
                // The optional email is for enquiries: not asked on the team's page (unless the code must go to it).
                <div className="si-cell" key="email" data-ok={emailReady ? "" : undefined} data-invalid={emailError ? "true" : undefined}>
                  <label htmlFor="email">{channels.phone ? labels.emailOptLabel : labels.emailLabel}</label>
                  <div>
                    <input
                      ref={order === 0 ? firstRef : undefined}
                      data-autofocus={order === 0 ? true : undefined}
                      id="email"
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      defaultValue={state.email}
                      required={!channels.phone}
                      aria-invalid={emailError ? true : undefined}
                      aria-describedby={emailError ? "sign-in-error" : channels.phone ? "email-hint" : undefined}
                      onChange={(e) => setEmailTyped(e.target.value)}
                    />
                  </div>
                </div>
              ) : null,
            )}
          </div>
          {phoneError || emailError ? (
            <p id="sign-in-error" role="alert" className="si-error">
              {error}
            </p>
          ) : null}
          {!channels.phone ? (
            <p id="phone-hint" className="si-hint">
              {labels.mobileOptHint}
            </p>
          ) : portal === "public" ? (
            <p id="email-hint" className="si-hint">
              {labels.emailOptHint}
            </p>
          ) : null}

          <button type="submit" name="intent" value="send" disabled={pending} className="si-btn" style={filled(share)}>
            {pending ? <span className="si-spin" aria-hidden="true" /> : null}
            {pending ? labels.sending : labels.sendCode}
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
    <div className="si-done si-opening" role="status">
      <span className="si-spin" aria-hidden="true" />
      <h2 id="si-title" className="si-title">
        {label}
      </h2>
    </div>
  );
}
