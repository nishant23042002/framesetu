"use client";

import { ArrowUpRightIcon } from "@/components/ui/icons";

/** A round "back to top" button for the footer. The arrow lifts on hover and the page glides up. */
export function BackToTop({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="ft-top"
      aria-label={label}
      onClick={() => {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
      }}
    >
      <ArrowUpRightIcon width={20} height={20} strokeWidth={1.6} />
    </button>
  );
}
