"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { acceptRightsAction, sendEmailCodeAction, submitForApprovalAction, verifyEmailCodeAction } from "@/app/[lang]/(portal)/creator/actions";

/** Verify the email address: type it, receive a 6-digit code, type that back. */
export function EmailVerify({ current, dev }: { current: string; dev: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState(current);
  const [step, setStep] = useState<"ask" | "code">("ask");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setErr(null);
    const r = await sendEmailCodeAction(email);
    setBusy(false);
    if (r.ok) setStep("code");
    else setErr(r.error);
  }
  async function verify() {
    setBusy(true);
    setErr(null);
    const r = await verifyEmailCodeAction(email, code);
    setBusy(false);
    if (r.ok) router.refresh();
    else setErr(r.error);
  }
  return (
    <div className="cs-verify">
      {step === "ask" ? (
        <>
          <label className="cs-f">
            <span>Your email address</span>
            <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button type="button" className="cs-go" disabled={busy || !email.includes("@")} onClick={send}>
            {busy ? "Sending…" : "Send me a code"}
          </button>
        </>
      ) : (
        <>
          <label className="cs-f">
            <span>The 6-digit code we emailed to {email}</span>
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            {dev ? <small>Development: the email is in the local mail inbox (Mailpit, port 56324).</small> : null}
          </label>
          <div className="cs-row">
            <button type="button" className="cs-go" disabled={busy || code.length !== 6} onClick={verify}>
              {busy ? "Checking…" : "Verify"}
            </button>
            <button type="button" className="cs-link" onClick={() => setStep("ask")}>Use a different address</button>
          </div>
        </>
      )}
      {err ? <p role="alert" className="cs-error">{err}</p> : null}
    </div>
  );
}

/** The rights wording, then the button that sends the page to the team. */
export function SubmitPage({ rightsDone, ready, blockers }: { rightsDone: boolean; ready: boolean; blockers: string[] }) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setErr(null);
    if (!rightsDone) {
      const r = await acceptRightsAction();
      if (!r.ok) {
        setBusy(false);
        return setErr(r.error);
      }
    }
    const r = await submitForApprovalAction();
    setBusy(false);
    if (r.ok) router.refresh();
    else setErr(r.error);
  }
  return (
    <div className="cs-verify">
      {!rightsDone ? (
        <label className="cs-chk">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>The photos and videos on my page are my own work, or I have the right to use them, and I have permission from the people in them. FrameSetu may show them on the platform.</span>
        </label>
      ) : null}
      {blockers.length > 0 ? (
        <ul className="cs-rules">{blockers.map((b) => <li key={b}>{b}</li>)}</ul>
      ) : null}
      <button type="button" className="cs-go" disabled={busy || !ready || (!rightsDone && !agreed)} onClick={send}>
        {busy ? "Sending…" : "Send my page for approval"}
      </button>
      {err ? <p role="alert" className="cs-error">{err}</p> : null}
    </div>
  );
}
