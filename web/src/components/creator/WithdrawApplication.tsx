"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { withdrawApplicationAction } from "@/app/[lang]/(site)/join/actions";
import { draftKey } from "@/components/studio/ApplyForm";
import { announceSessionChange } from "@/lib/auth/use-session";

/** Take an application back, after being asked once more. The database allows it only while it is open. */
export function WithdrawApplication({
  applicationId,
  userId,
  labels,
}: {
  applicationId: string;
  userId: string;
  labels: { withdraw: string; title: string; text: string; confirm: string; keep: string; busy: string; error: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <>
      <button type="button" className="cs-link cs-withdraw" onClick={() => dialog.current?.showModal()}>
        {labels.withdraw}
      </button>
      <dialog ref={dialog} className="cs-dialog" aria-labelledby="cs-withdraw-title" data-lenis-prevent="">
        <h3 id="cs-withdraw-title">{labels.title}</h3>
        <p>{labels.text}</p>
        {failed ? (
          <p className="cs-error" role="alert">
            {labels.error}
          </p>
        ) : null}
        <div>
          <button type="button" className="cs-go cs-go-ghost" onClick={() => dialog.current?.close()} disabled={busy}>
            {labels.keep}
          </button>
          <button
            type="button"
            className="cs-go"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setFailed(false);
              const res = await withdrawApplicationAction(applicationId);
              setBusy(false);
              if (!res.ok) return setFailed(true);
              try {
                window.localStorage.removeItem(draftKey(userId));
              } catch {
                // Nothing to clean up if the store is blocked.
              }
              dialog.current?.close();
              announceSessionChange();
              router.refresh();
            }}
          >
            {busy ? labels.busy : labels.confirm}
          </button>
        </div>
      </dialog>
    </>
  );
}
