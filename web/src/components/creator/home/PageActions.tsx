"use client";

import { useEffect, useState, useTransition } from "react";
import { setPageVisibleAction } from "@/app/[lang]/(portal)/creator/actions";

/** Send the page's address on: the phone's share sheet (WhatsApp is one tap away), or the clipboard on a computer. */
export function ShareButton({ path, title }: { path: string; title: string }) {
  const [said, setSaid] = useState<string | null>(null);
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(null), 2600);
    return () => clearTimeout(t);
  }, [said]);

  async function share() {
    const url = `${window.location.origin}${path}`;
    if (window.matchMedia("(pointer: coarse)").matches && navigator.share) {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setSaid("Link copied");
    } catch {
      setSaid("Copy the address above");
    }
  }

  return (
    <button type="button" className="sx-btn sx-quiet" onClick={share}>
      <span aria-live="polite">{said ?? "Share link"}</span>
    </button>
  );
}

/** Brings back a page the creator had hidden. */
export function ShowPageButton() {
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  return (
    <>
      <button
        type="button"
        className="sx-btn sx-gold"
        disabled={busy}
        onClick={() =>
          start(async () => {
            const r = await setPageVisibleAction(true);
            setError(r.ok ? "" : r.error);
          })
        }
      >
        {busy ? "Showing…" : "Show my page"}
      </button>
      {error ? <p role="alert">{error}</p> : null}
    </>
  );
}
