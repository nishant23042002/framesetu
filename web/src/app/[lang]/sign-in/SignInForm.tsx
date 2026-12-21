"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { cn } from "@/components/ui/cn";
import { buttonClass } from "@/components/ui/Button";
import { signInAction } from "./actions";
import { initialSignInState, type SignInChannel, type SignInErrorCode, type SignInState } from "./state";

export type SignInLabels = {
  phoneLabel: string;
  phonePrefix: string;
  phoneHint: string;
  emailLabel: string;
  emailHint: string;
  sendCode: string;
  sending: string;
  useEmail: string;
  usePhone: string;
  codeLabel: string;
  /** Contains {target}. */
  codeHint: string;
  /** Contains {target}. */
  codeSent: string;
  verify: string;
  verifying: string;
  /** Contains {seconds}. */
  resendIn: string;
  resendReady: string;
  resend: string;
  changePhone: string;
  changeEmail: string;
  errors: Record<SignInErrorCode, string>;
};

/**
 * The sign-in form: one form, two steps (ask for a code, then enter it). Accessible by design:
 * visible labels, 16px fields, errors tied to the field and announced, no puzzle or timed typing
 * (WCAG 3.3.8), a code field that accepts paste and the phone's code suggestion
 * (autocomplete="one-time-code"), and a resend button that says when it will be ready.
 */
export function SignInForm({
  labels,
  next,
  lang,
  channels,
}: {
  labels: SignInLabels;
  next: string;
  lang: string;
  channels: { phone: boolean; email: boolean };
}) {
  const [initialState] = useState<SignInState>(() => ({
    ...initialSignInState,
    channel: channels.phone ? "phone" : "email",
  }));
  const [state, action, pending] = useActionState(signInAction, initialState);
  const channel: SignInChannel = state.channel;
  const codeStep = state.step === "code";

  const [now, setNow] = useState<number | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  // A one-second clock for the resend countdown, only while a code is waiting to be entered.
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

  // Move the cursor to where the person types next.
  // (Every answer from the server is a new state object, so this also runs after a wrong code.)
  useEffect(() => {
    if (state === initialState) return;
    if (codeStep) codeRef.current?.focus();
    else firstFieldRef.current?.focus();
  }, [state, codeStep, initialState]);

  const secondsLeft = now === null ? 0 : Math.max(0, Math.ceil((state.resendAt - now) / 1000));
  const error = state.error ? labels.errors[state.error] : null;
  const fieldErrorId = "sign-in-error";
  const target = state.maskedTarget;

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="channel" value={channel} />
      {/* A trap for form-filling bots: people never see or fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      {codeStep ? (
        <>
          <input type="hidden" name="target" value={state.target} />
          <div className="flex flex-col gap-1">
            <label htmlFor="code" className="text-xs tracking-[0.06em] text-muted">
              {labels.codeLabel}
            </label>
            <input
              ref={codeRef}
              id="code"
              name="code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              maxLength={12}
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${fieldErrorId} code-hint` : "code-hint"}
              className={cn(
                "min-h-[52px] rounded-[10px] border bg-surface px-3 text-center text-[22px] tracking-[0.5em] text-ink",
                error ? "border-danger" : "border-field",
              )}
            />
            <p id="code-hint" className="text-xs text-muted">
              {labels.codeHint.replace("{target}", target)}
            </p>
            {error ? (
              <p id={fieldErrorId} role="alert" className="text-xs text-danger">
                {error}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            name="intent"
            value="verify"
            disabled={pending}
            className={buttonClass("primary", "w-full")}
          >
            {pending ? labels.verifying : labels.verify}
          </button>

          <div className="flex flex-col gap-3 text-sm">
            <button
              type="submit"
              name="intent"
              value="send"
              formNoValidate
              disabled={pending || secondsLeft > 0}
              className="min-h-[44px] self-start text-left text-ink underline underline-offset-4 enabled:hover:text-accent disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
            >
              {secondsLeft > 0 ? labels.resendIn.replace("{seconds}", String(secondsLeft)) : labels.resend}
            </button>
            <button
              type="submit"
              name="intent"
              value="back"
              formNoValidate
              className="min-h-[44px] self-start text-left text-ink underline underline-offset-4 hover:text-accent"
            >
              {channel === "phone" ? labels.changePhone : labels.changeEmail}
            </button>
          </div>
          {/* Said out loud (not shown twice): a code went out, and when the resend button is ready. */}
          <p className="sr-only" role="status" aria-live="polite">
            {state.sentCount > 0 ? labels.codeSent.replace("{target}", target) : ""}
            {secondsLeft === 0 && now !== null ? ` ${labels.resendReady}` : ""}
          </p>
        </>
      ) : (
        <>
          {channel === "phone" ? (
            <div className="flex flex-col gap-1">
              <label htmlFor="phone" className="text-xs tracking-[0.06em] text-muted">
                {labels.phoneLabel}
              </label>
              <div
                className={cn(
                  "flex min-h-[44px] items-stretch overflow-hidden rounded-[10px] border bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent",
                  error ? "border-danger" : "border-field",
                )}
              >
                <span
                  aria-hidden="true"
                  className="flex items-center border-r border-line px-3 text-base text-muted"
                >
                  {labels.phonePrefix}
                </span>
                <input
                  ref={firstFieldRef}
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  required
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${fieldErrorId} phone-hint` : "phone-hint"}
                  className="min-w-0 flex-1 bg-transparent px-3 text-base text-ink outline-none"
                />
              </div>
              <p id="phone-hint" className="text-xs text-muted">
                {labels.phoneHint}
              </p>
              {error ? (
                <p id={fieldErrorId} role="alert" className="text-xs text-danger">
                  {error}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <label htmlFor="email" className="text-xs tracking-[0.06em] text-muted">
                {labels.emailLabel}
              </label>
              <input
                ref={firstFieldRef}
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${fieldErrorId} email-hint` : "email-hint"}
                className={cn(
                  "min-h-[44px] rounded-[10px] border bg-surface px-3 text-base text-ink",
                  error ? "border-danger" : "border-field",
                )}
              />
              <p id="email-hint" className="text-xs text-muted">
                {labels.emailHint}
              </p>
              {error ? (
                <p id={fieldErrorId} role="alert" className="text-xs text-danger">
                  {error}
                </p>
              ) : null}
            </div>
          )}

          <button
            type="submit"
            name="intent"
            value="send"
            disabled={pending}
            className={buttonClass("primary", "w-full")}
          >
            {pending ? labels.sending : labels.sendCode}
          </button>

          {channels.phone && channels.email ? (
            <button
              type="submit"
              name="intent"
              value={channel === "phone" ? "use-email" : "use-phone"}
              formNoValidate
              className="min-h-[44px] self-start text-left text-sm text-ink underline underline-offset-4 hover:text-accent"
            >
              {channel === "phone" ? labels.useEmail : labels.usePhone}
            </button>
          ) : null}
        </>
      )}
    </form>
  );
}
