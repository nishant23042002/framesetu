"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CloseIcon } from "@/components/ui/icons";
import { announceSessionChange } from "@/lib/auth/use-session";
import { istDateTime } from "@/lib/dates";
import { loadNoticesAction, markAllNoticesReadAction, markNoticeReadAction } from "@/lib/notice-actions";
import type { Notice } from "@/lib/notifications";

export type NoticeLabels = { title: string; empty: string; markAll: string; close: string; loading: string; new: string };

const OPEN = "framesetu:notices";

/** Opens the notification drawer from anywhere on the page. */
export const openNotices = () => window.dispatchEvent(new Event(OPEN));

/**
 * The notification drawer: one per page, opened by the header menu, the phone menu or a console's bell. It asks the
 * server only when it is opened, so it costs nothing until then. It is a real <dialog>, so Escape closes it and
 * focus goes back to the button that opened it.
 */
export function NoticeCenter({ labels }: { labels: NoticeLabels }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notice[] | null>(null);
  const router = useRouter();

  useEffect(() => {
    const show = () => {
      setItems(null);
      setOpen(true);
    };
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);

  useEffect(() => {
    const el = dialog.current;
    if (!open || !el) return;
    if (!el.open) el.showModal();
    let live = true;
    loadNoticesAction()
      .then((list) => live && setItems(list ?? []))
      .catch(() => live && setItems([]));
    return () => {
      live = false;
    };
  }, [open]);

  const close = useCallback(() => {
    dialog.current?.close();
    setOpen(false);
  }, []);

  const changed = () => {
    announceSessionChange();
    router.refresh();
  };

  const unread = items?.filter((n) => n.unread).length ?? 0;

  // Nothing on the page until it is asked for.
  if (!open) return null;

  return (
    <dialog
      ref={dialog}
      className="nc"
      data-lenis-prevent=""
      aria-labelledby="nc-title"
      onClose={() => setOpen(false)}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="nc-in">
        <header className="nc-top">
          <h2 id="nc-title">{labels.title}</h2>
          <button type="button" className="nc-x" aria-label={labels.close} onClick={close}>
            <CloseIcon />
          </button>
        </header>
        {unread > 0 ? (
          <button
            type="button"
            className="nc-all"
            onClick={async () => {
              setItems((list) => list?.map((n) => ({ ...n, unread: false })) ?? null);
              await markAllNoticesReadAction();
              changed();
            }}
          >
            {labels.markAll}
          </button>
        ) : null}
        {items === null ? (
          <p className="nc-empty" role="status">{labels.loading}</p>
        ) : items.length === 0 ? (
          <p className="nc-empty">{labels.empty}</p>
        ) : (
          <ul className="nc-list">
            {items.map((n) => (
              <li key={n.id} data-unread={n.unread ? "" : undefined}>
                <a
                  href={n.href}
                  onClick={async (e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                    e.preventDefault();
                    if (n.unread) await markNoticeReadAction(n.id);
                    // A full load on purpose: the website and the consoles are different frames.
                    window.location.assign(n.href);
                  }}
                >
                  <b>
                    {n.title}
                    {n.unread ? <em>{labels.new}</em> : null}
                  </b>
                  <span>{n.body}</span>
                  <time dateTime={n.at}>{istDateTime(n.at)}</time>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
