"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { confirmReauthAction, sendReauthCodeAction } from "@/lib/auth/reauth-actions";

/**
 * What every part of the team console shares:
 *   - the "verification window": sensitive actions need a sign-in code no older than a few minutes. When it has run
 *     out, a new code is asked for right here, so nothing typed on the page is lost;
 *   - one confirmation window for actions that are hard to take back;
 *   - the small messages that say what happened (they stay even when the card that was acted on disappears).
 */
export type ConfirmOptions = { title: string; text: string; confirmLabel: string; danger?: boolean };
type Toast = { id: number; text: string };
type Console = {
  requestReauth: () => Promise<boolean>;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  notify: (text: string) => void;
  /** Milliseconds left in the verification window; null until the browser knows. */
  left: number | null;
};

const Ctx = createContext<Console | null>(null);

export function useConsole(): Console {
  const value = useContext(Ctx);
  if (!value) throw new Error("useConsole needs ConsoleProvider");
  return value;
}

export function ConsoleProvider({ signedInAt, windowMinutes, children }: { signedInAt: number; windowMinutes: number; children: ReactNode }) {
  const [confirmedAt, setConfirmedAt] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const since = Math.max(signedInAt, confirmedAt);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, since + windowMinutes * 60_000 - Date.now()));
    const first = window.setTimeout(tick, 0);
    const every = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, [since, windowMinutes]);

  const notify = useCallback((text: string) => {
    const id = nextId.current++;
    setToasts((list) => [...list.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 9000);
  }, []);

  // ---- the confirmation window ----
  const [ask, setAsk] = useState<ConfirmOptions | null>(null);
  const answer = useRef<((yes: boolean) => void) | null>(null);
  const confirmDialog = useRef<HTMLDialogElement>(null);
  const confirm = useCallback((options: ConfirmOptions) => {
    setAsk(options);
    return new Promise<boolean>((resolve) => {
      answer.current = resolve;
    });
  }, []);
  useEffect(() => {
    if (ask && confirmDialog.current && !confirmDialog.current.open) confirmDialog.current.showModal();
  }, [ask]);
  const closeConfirm = (yes: boolean) => {
    confirmDialog.current?.close();
    setAsk(null);
    answer.current?.(yes);
    answer.current = null;
  };

  // ---- the new-code window ----
  const [step, setStep] = useState<"closed" | "ask" | "code">("closed");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const verified = useRef<((ok: boolean) => void) | null>(null);
  const reauthDialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  const requestReauth = useCallback(() => {
    setStep("ask");
    setCode("");
    setError(null);
    return new Promise<boolean>((resolve) => {
      verified.current = resolve;
    });
  }, []);
  useEffect(() => {
    const el = reauthDialog.current;
    if (step !== "closed" && el && !el.open) el.showModal();
  }, [step]);
  const closeReauth = (ok: boolean) => {
    reauthDialog.current?.close();
    setStep("closed");
    verified.current?.(ok);
    verified.current = null;
  };

  const send = async () => {
    setBusy(true);
    setError(null);
    const res = await sendReauthCodeAction().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError(res?.error ?? "We could not send the code.");
    setSentTo(res.masked);
    setStep("code");
  };
  const check = async (value: string) => {
    setBusy(true);
    setError(null);
    const res = await confirmReauthAction(value).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setCode("");
      return setError(res?.error ?? "We could not confirm the code.");
    }
    setConfirmedAt(Date.now());
    closeReauth(true);
    router.refresh();
  };

  return (
    <Ctx.Provider value={{ requestReauth, confirm, notify, left }}>
      {children}

      <div className="pt-toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id}>{t.text}</p>
        ))}
      </div>

      <dialog
        ref={confirmDialog}
        className="pt-dialog"
        aria-labelledby="pt-confirm-title"
        data-lenis-prevent=""
        onCancel={(e) => {
          e.preventDefault();
          closeConfirm(false);
        }}
      >
        {ask ? (
          <>
            <h2 id="pt-confirm-title">{ask.title}</h2>
            <p>{ask.text}</p>
            <div className="pt-dialog-foot">
              <button type="button" className="pt-btn pt-btn-quiet" onClick={() => closeConfirm(false)}>
                Cancel
              </button>
              <button type="button" className={ask.danger ? "pt-btn pt-btn-danger" : "pt-btn"} onClick={() => closeConfirm(true)}>
                {ask.confirmLabel}
              </button>
            </div>
          </>
        ) : null}
      </dialog>

      <dialog
        ref={reauthDialog}
        className="pt-dialog"
        aria-labelledby="pt-reauth-title"
        data-lenis-prevent=""
        data-testid="reauth"
        onCancel={(e) => {
          e.preventDefault();
          closeReauth(false);
        }}
      >
        {step !== "closed" ? (
          <>
            <h2 id="pt-reauth-title">Confirm it is you</h2>
            {step === "ask" ? (
              <>
                <p>Decisions like this need a sign-in code from the last {windowMinutes} minutes. What you typed on this page stays.</p>
                {error ? (
                  <p className="pt-err" role="alert">
                    {error}
                  </p>
                ) : null}
                <div className="pt-dialog-foot">
                  <button type="button" className="pt-btn pt-btn-quiet" onClick={() => closeReauth(false)}>
                    Cancel
                  </button>
                  <button type="button" className="pt-btn" disabled={busy} onClick={send}>
                    {busy ? "Sending…" : "Send me a code"}
                  </button>
                </div>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void check(code);
                }}
              >
                <p>We sent a 6-digit code to {sentTo}.</p>
                <label className="pt-field">
                  <span>6-digit code</span>
                  <input
                    id="reauth-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={6}
                    value={code}
                    aria-invalid={error ? true : undefined}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, "").slice(0, 6);
                      setCode(value);
                      if (value.length === 6 && !busy) void check(value);
                    }}
                  />
                </label>
                {error ? (
                  <p className="pt-err" role="alert">
                    {error}
                  </p>
                ) : null}
                <div className="pt-dialog-foot">
                  <button type="button" className="pt-btn pt-btn-quiet" onClick={() => closeReauth(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="pt-btn" disabled={busy || code.length !== 6}>
                    {busy ? "Checking…" : "Confirm"}
                  </button>
                </div>
              </form>
            )}
          </>
        ) : null}
      </dialog>
    </Ctx.Provider>
  );
}

/** The top bar's sign that sensitive actions will, or will not, ask for a code first. Tap to do it now. */
export function FreshBadge() {
  const { left, requestReauth } = useConsole();
  const open = (left ?? 0) > 0;
  const clock = left ? `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}` : "";
  return (
    <button
      type="button"
      className="pt-fresh"
      data-open={open ? "" : undefined}
      onClick={() => void requestReauth()}
      title={open ? "Sensitive actions will not ask for a code until this runs out." : "Sensitive actions will ask for a new code."}
    >
      <i aria-hidden="true" />
      <span>{left === null ? "Verification window" : open ? `Verified ${clock}` : "Code needed"}</span>
    </button>
  );
}
