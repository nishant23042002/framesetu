"use client";

import { useState } from "react";

/** Puts the public page's address on the clipboard, so a creator can paste it into a chat. */
export function CopyLink({ path }: { path: string }) {
  const [said, setSaid] = useState("Copy page link");

  async function copy() {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setSaid("Link copied");
    } catch {
      // No clipboard (an old phone, or not allowed): show the address so it can be copied by hand.
      setSaid(url);
    }
  }

  return (
    <button type="button" className="st-item" onClick={copy}>
      <span aria-live="polite">{said}</span>
    </button>
  );
}
