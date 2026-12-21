"use client";

import { useEffect } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { MAX_SHORTLIST } from "@/lib/shortlist/logic";
import {
  clearNote,
  clearShortlist,
  removeFromShortlist,
  useShortlist,
  useShortlistNote,
} from "@/lib/shortlist/store";

export type TrayCopy = {
  tray: string;
  count: string;
  slotEmpty: string;
  remove: string;
  clear: string;
  compare: string;
  enquire: string;
  added: string;
  removed: string;
  full: string;
};

/**
 * The shortlist tray: up to three saved creators, kept in this browser (no login). It floats above the
 * phone tab bar, and bottom centre on larger screens. Compare and Get quotes are drawn only when the
 * enquiries feature is switched on (M4a); until then the tray shows the slots and a way to remove or
 * clear them. A short spoken and visible note follows every change.
 */
export function ShortlistTray({ copy, showActions }: { copy: TrayCopy; showActions: boolean }) {
  const list = useShortlist();
  const note = useShortlistNote();

  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(clearNote, 2600);
    return () => window.clearTimeout(id);
  }, [note]);

  const noteText = note ? copy[note.kind].replace("{name}", note.name) : "";

  return (
    <>
      {list.length > 0 ? (
        <section className="tray" aria-label={copy.tray}>
          <span className="cnt">{copy.count.replace("{n}", String(list.length))}</span>
          <div className="tray-slots">
            {Array.from({ length: MAX_SHORTLIST }, (_, i) => {
              const item = list[i];
              return item ? (
                <button
                  key={item.id}
                  type="button"
                  className="slot"
                  style={{ background: item.art }}
                  aria-label={copy.remove.replace("{name}", item.name)}
                  onClick={() => removeFromShortlist(item.id)}
                >
                  <span className="slot-x" aria-hidden="true">
                    <CloseIcon width={16} height={16} />
                  </span>
                </button>
              ) : (
                <span key={`empty-${i}`} className="slot" role="img" aria-label={copy.slotEmpty}>
                  +
                </span>
              );
            })}
          </div>
          {showActions ? (
            <>
              <button type="button" className="tray-btn">
                {copy.compare}
              </button>
              <button type="button" className="tray-btn solid">
                {copy.enquire}
              </button>
            </>
          ) : (
            <button type="button" className="tray-btn" onClick={clearShortlist}>
              {copy.clear}
            </button>
          )}
        </section>
      ) : null}
      <div role="status" aria-live="polite" className={noteText ? "tray-live" : "sr-only"}>
        {noteText}
      </div>
    </>
  );
}
