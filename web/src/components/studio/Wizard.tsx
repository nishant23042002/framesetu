"use client";

import { useState, type ReactNode } from "react";

export type WizardStep = {
  id: string;
  title: string;
  lead: string;
  optional?: boolean;
  ok: () => boolean;
  body: ReactNode;
};

/**
 * The step-by-step shell used by the Creator Studio's first-time setup and by the Join application: a progress
 * bar, a title, the step's content, and Back, Skip and Next. Each step says whether it is complete (ok), and Next
 * stays off until it is. Optional steps can be skipped.
 */
export function Wizard({
  eyebrow,
  steps,
  doneLabel,
  onDone,
  onSample,
  busy,
  error,
}: {
  eyebrow: string;
  steps: WizardStep[];
  doneLabel: string;
  onDone: () => void;
  onSample?: () => void;
  busy?: boolean;
  error?: string | null;
}) {
  const [i, setI] = useState(0);
  const s = steps[i]!;
  const last = i === steps.length - 1;
  const ok = s.ok();
  const go = () => (last ? onDone() : setI(i + 1));
  return (
    <section className="cs-panel cs-setup" aria-labelledby="cs-step-h">
      <div className="cs-setup-top">
        <p className="cs-eyebrow">
          {eyebrow} · Step {i + 1} of {steps.length}
        </p>
        {onSample ? (
          <button type="button" className="cs-link" onClick={onSample}>
            Use sample answers
          </button>
        ) : null}
      </div>
      <div className="cs-prog" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={i + 1} aria-label="Progress">
        {steps.map((x, k) => (
          <i key={x.id} data-on={k <= i ? "" : undefined} />
        ))}
      </div>
      <h2 id="cs-step-h">{s.title}</h2>
      <p className="cs-lead">{s.lead}</p>
      <div className="cs-step" key={s.id}>
        {s.body}
      </div>
      {error ? (
        <p role="alert" className="cs-error">
          {error}
        </p>
      ) : null}
      <div className="cs-setup-foot">
        <button type="button" className="cs-go cs-go-ghost" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0 || busy}>
          Back
        </button>
        <span className="cs-sp" />
        {s.optional && !last ? (
          <button type="button" className="cs-link" onClick={go}>
            Skip
          </button>
        ) : null}
        <button type="button" className="cs-go" disabled={!ok || busy} onClick={go}>
          {last ? (busy ? "Sending…" : doneLabel) : "Next"}
        </button>
      </div>
    </section>
  );
}
