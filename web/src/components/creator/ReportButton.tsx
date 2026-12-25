"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { sendReportAction } from "@/app/[lang]/(site)/creators/report-actions";
import { REPORT_REASONS, type ReportReason } from "@/lib/creators/report";
import "@/styles/report.css";

export type ReportLabels = {
  page: string;
  photo: string;
  pageTitle: string;
  photoTitle: string;
  intro: string;
  reason: string;
  reasonPick: string;
  reasons: Record<ReportReason, string>;
  details: string;
  contact: string;
  contactHint: string;
  send: string;
  sending: string;
  cancel: string;
  close: string;
  doneTitle: string;
  doneBody: string;
  errors: { pickReason: string; needDetails: string; invalid: string; tooMany: string; gone: string; failed: string };
};

type Target = { targetType: "creator" | "item"; targetId: string; labels: ReportLabels };

/** "Report this page" under a creator's page, and "Report this photo" in the photo viewer. No sign-in is needed. */
export function ReportButton({ targetType, targetId, labels }: Target) {
  const [open, setOpen] = useState(false);
  const photo = targetType === "item";
  return (
    <>
      <button
        type="button"
        className={photo ? "cs-rep-photo" : "cs-rep-link"}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {photo ? (
          <>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 21V4m0 0h11l-2 4 2 4H5" />
            </svg>
            {labels.photo}
          </>
        ) : (
          labels.page
        )}
      </button>
      {open ? <ReportDialog targetType={targetType} targetId={targetId} labels={labels} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function ReportDialog({ targetType, targetId, labels, onClose }: Target & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  // Closing (button, Escape or a tap outside) goes through dialog.close(), which also puts focus back.
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);
  const close = () => dialog.current?.close();

  return (
    <dialog
      ref={dialog}
      className="cs-rep"
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="cs-rep-in">
        <ReportForm targetType={targetType} targetId={targetId} labels={labels} titleId={`${id}-title`} onClose={close} />
      </div>
    </dialog>
  );
}

/**
 * The report itself, shared by the dialog and the Report and takedown page. In the dialog it names what is
 * being reported; on the page (`pages` given) the visitor picks the creator's page from a list.
 */
export function ReportForm({
  targetType,
  targetId,
  labels,
  titleId,
  onClose,
  pages,
}: Target & { titleId?: string; onClose?: () => void; pages?: { id: string; name: string }[] }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = useRef<HTMLDivElement>(null);

  // The thank-you is much shorter than the form, so on a long page it would be left out of view.
  useEffect(() => {
    if (!sent) return;
    done.current?.focus({ preventScroll: true });
    done.current?.scrollIntoView({ block: "nearest" });
  }, [sent]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const target = pages ? text("page") : targetId;
    const reason = text("reason");
    if (!target) return setError("Choose the page this is about.");
    if (!reason) return setError(labels.errors.pickReason);
    if (reason === "other" && !text("details")) return setError(labels.errors.needDetails);
    setBusy(true);
    setError(null);
    try {
      const result = await sendReportAction({ targetType, targetId: target, reason, details: text("details"), contact: text("contact"), trap: text("fs-ref") });
      if (result.ok) setSent(true);
      else setError(labels.errors[result.error]);
    } catch {
      setError(labels.errors.failed);
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <div className="cs-rep-done" role="status" ref={done} tabIndex={-1}>
        <h2 id={titleId}>{labels.doneTitle}</h2>
        <p>{labels.doneBody}</p>
        {onClose ? (
          <div className="cs-rep-actions">
            <button type="button" onClick={onClose}>
              {labels.close}
            </button>
          </div>
        ) : (
          <div className="cs-rep-actions">
            <button type="button" onClick={() => setSent(false)}>
              Send another report
            </button>
          </div>
        )}
      </div>
    );

  return (
    <form onSubmit={submit} noValidate>
      <h2 id={titleId}>{pages ? "Send a report" : targetType === "item" ? labels.photoTitle : labels.pageTitle}</h2>
      <p className="cs-rep-intro">{labels.intro}</p>
      {pages ? (
        <label>
          Which page is it about?
          <select name="page" defaultValue="">
            <option value="" disabled>
              {labels.reasonPick}
            </option>
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {page.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label>
        {labels.reason}
        <select name="reason" defaultValue="">
          <option value="" disabled>
            {labels.reasonPick}
          </option>
          {(Object.keys(REPORT_REASONS) as ReportReason[]).map((code) => (
            <option key={code} value={code}>
              {labels.reasons[code]}
            </option>
          ))}
        </select>
      </label>
      <label>
        {labels.details}
        <textarea name="details" rows={3} maxLength={2000} />
      </label>
      <div className="cs-rep-field">
        <label>
          {labels.contact}
          <input name="contact" maxLength={200} autoComplete="off" aria-describedby={`${id}-contact`} />
        </label>
        <small id={`${id}-contact`}>{labels.contactHint}</small>
      </div>
      {/* A trap for bots: people never see it or reach it with the keyboard. */}
      <div className="cs-rep-trap" aria-hidden="true">
        <input name="fs-ref" tabIndex={-1} autoComplete="off" />
      </div>
      {error ? (
        <p className="cs-rep-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="cs-rep-actions">
        {onClose ? (
          <button type="button" onClick={onClose}>
            {labels.cancel}
          </button>
        ) : null}
        <button type="submit" disabled={busy}>
          {busy ? labels.sending : labels.send}
        </button>
      </div>
    </form>
  );
}
