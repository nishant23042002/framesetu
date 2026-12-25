"use client";

import { useRef, useState, type ReactNode } from "react";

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
 *
 * `flags` marks steps the team asked to be changed: a mark on the progress bar, and their note at the top of the
 * step. `step` and `onStepChange` let the page move to a step (a flagged one, or where a saved draft stopped).
 * `rail` adds the list of all the steps beside the form on wide screens (the Join application).
 */
export function Wizard({
  eyebrow,
  steps,
  doneLabel,
  onDone,
  onSample,
  busy,
  busyLabel = "Sending…",
  error,
  flags,
  flagLabel,
  step,
  onStepChange,
  rail,
}: {
  eyebrow: string;
  steps: WizardStep[];
  doneLabel: string;
  onDone: () => void;
  onSample?: () => void;
  busy?: boolean;
  busyLabel?: string;
  error?: string | null;
  flags?: Partial<Record<string, string>>;
  flagLabel?: string;
  step?: number;
  onStepChange?: (index: number) => void;
  rail?: boolean;
}) {
  const [own, setOwn] = useState(0);
  const panel = useRef<HTMLElement>(null);
  const i = Math.min(Math.max(step ?? own, 0), steps.length - 1);
  const s = steps[i]!;
  const last = i === steps.length - 1;
  const ok = s.ok();
  const note = flags?.[s.id];

  const move = (to: number) => {
    setOwn(to);
    onStepChange?.(to);
    // On a phone the next question would otherwise start off the screen.
    if ((panel.current?.getBoundingClientRect().top ?? 0) < 0) panel.current?.scrollIntoView({ block: "start" });
  };
  const go = () => (last ? onDone() : move(i + 1));

  const form = (
    <section ref={panel} className="cs-panel cs-setup" aria-labelledby="cs-step-h">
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
          <i key={x.id} data-on={k <= i ? "" : undefined} data-flag={flags?.[x.id] ? "" : undefined} />
        ))}
      </div>
      <h2 id="cs-step-h">{s.title}</h2>
      <p className="cs-lead">{s.lead}</p>
      {note ? (
        <p className="cs-flag" role="note">
          <b>{flagLabel}</b>
          <span>{note}</span>
        </p>
      ) : null}
      <div className="cs-step" key={s.id}>
        {s.body}
      </div>
      {error ? (
        <p role="alert" className="cs-error">
          {error}
        </p>
      ) : null}
      <div className="cs-setup-foot">
        <button type="button" className="cs-go cs-go-ghost" onClick={() => move(i - 1)} disabled={i === 0 || busy}>
          Back
        </button>
        <span className="cs-sp" />
        {s.optional && !last ? (
          <button type="button" className="cs-link" onClick={go}>
            Skip
          </button>
        ) : null}
        <button type="button" className="cs-go" disabled={!ok || busy} onClick={go}>
          {last ? (busy ? busyLabel : doneLabel) : "Next"}
        </button>
      </div>
    </section>
  );
  if (!rail) return form;

  // A step can be opened from the list once everything before it is filled in (or it is behind you).
  const firstOpen = steps.findIndex((x) => !x.ok());
  return (
    <div className="cs-wiz">
      <nav className="cs-rail" aria-label="Steps">
        <ol>
          {steps.map((x, k) => (
            <li key={x.id}>
              <button
                type="button"
                aria-current={k === i ? "step" : undefined}
                data-done={k < i && x.ok() ? "" : undefined}
                data-flag={flags?.[x.id] ? "" : undefined}
                disabled={busy || !(k <= i || firstOpen < 0 || k <= firstOpen)}
                onClick={() => move(k)}
              >
                {x.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      {form}
    </div>
  );
}
