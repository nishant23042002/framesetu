import { creatorStatusAction } from "@/lib/admin/creator-actions";
import { ActionForm } from "./ActionForm";

/** The buttons that fit where a creator's page is now. Server component. */
export function CreatorDecision({ id, status, name }: { id: string; status: string; name: string }) {
  if (status === "draft") return <p className="pt-muted">Still a draft. The creator sends it for approval when it is ready.</p>;
  if (status === "rejected") return <p className="pt-muted">Sent back. It returns here when the creator sends it again.</p>;
  return (
    <ActionForm action={creatorStatusAction} className="pt-form" label={`Decide on ${name}`}>
      <input type="hidden" name="id" value={id} />
      {status === "suspended" ? (
        <div className="pt-row">
          <button type="submit" name="decision" value="reinstate" className="pt-btn">
            Put it back on the website
          </button>
        </div>
      ) : (
        <>
          <label className="pt-field">
            <span>{status === "pending" ? "Note to the creator (needed to send it back)" : "Reason (needed to suspend)"}</span>
            <textarea name="note" rows={2} maxLength={500} />
          </label>
          <div className="pt-row">
            {status === "pending" ? (
              <>
                <button type="submit" name="decision" value="approve" className="pt-btn">
                  Approve and put it on the website
                </button>
                <button type="submit" name="decision" value="reject" className="pt-btn pt-btn-quiet">
                  Send back
                </button>
              </>
            ) : (
              <button
                type="submit"
                name="decision"
                value="suspend"
                className="pt-btn pt-btn-danger"
                data-confirm={`Take ${name} off the website until you put it back?`}
                data-confirm-label="Suspend"
                data-danger=""
              >
                Suspend the page
              </button>
            )}
          </div>
        </>
      )}
    </ActionForm>
  );
}
