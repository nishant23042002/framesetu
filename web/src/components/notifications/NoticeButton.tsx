"use client";

import { openNotices } from "./NoticeCenter";

export const BELL = (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4.6 1.9 6 1.9 6H4.6s1.9-1.4 1.9-6Z" />
    <path d="M10.2 19.2a2 2 0 0 0 3.6 0" />
  </svg>
);

/** The bell in a console's top bar. `unreadTemplate` contains {n}. */
export function NoticeButton({ unread, label, unreadTemplate }: { unread: number; label: string; unreadTemplate: string }) {
  return (
    <button
      type="button"
      className="nc-bell"
      onClick={openNotices}
      aria-label={unread > 0 ? `${label}, ${unreadTemplate.replace("{n}", String(unread))}` : label}
    >
      {BELL}
      {unread > 0 ? <em aria-hidden="true">{unread > 9 ? "9+" : unread}</em> : null}
    </button>
  );
}
