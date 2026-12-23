"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { BookmarkIcon } from "@/components/ui/icons";
import { MAX_SHORTLIST } from "@/lib/shortlist/logic";
import { useShortlist } from "@/lib/shortlist/store";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Folded away at the right edge so it never sits over a section; one click on the little tab slides it out,
 * and Escape, a click elsewhere or the tab again tucks it back. Two small tools that used to sit in the header: the light/dark button and the shortlist. They now float
 * at the bottom right as one compact glass capsule, so the header stays calm. On phones the shortlist is
 * already a tab in the bottom bar, so only the theme button shows there.
 */
export function FloatingTools({
  toDark,
  toLight,
  shortlistHref,
  shortlistLabel,
  toolsLabel,
}: {
  toDark: string;
  toLight: string;
  shortlistHref: string | null;
  shortlistLabel: string;
  toolsLabel: string;
}) {
  const n = useShortlist().length;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="tools" ref={root} data-open={open ? "" : undefined}>
      <div className="tools-panel" id={panelId} inert={!open}>
        <ThemeToggle toDarkLabel={toDark} toLightLabel={toLight} className="tools-btn" />
        {shortlistHref ? (
          <Link href={shortlistHref} className="tools-btn tools-list" data-n={n > 0 ? n : undefined}>
            <BookmarkIcon width={20} height={20} strokeWidth={1.5} />
            <span className="sr-only">
              {shortlistLabel} {n}/{MAX_SHORTLIST}
            </span>
            {n > 0 ? (
              <b className="tools-badge" aria-hidden="true">
                {n}
              </b>
            ) : null}
          </Link>
        ) : null}
      </div>
      <button
        type="button"
        className="tools-tab"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={toolsLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M14.5 6l-6 6 6 6" />
        </svg>
        {n > 0 && !open ? <i className="tools-dot" aria-hidden="true" /> : null}
      </button>
    </div>
  );
}
