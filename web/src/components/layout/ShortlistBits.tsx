"use client";

import Link from "next/link";
import { BookmarkIcon } from "@/components/ui/icons";
import { MAX_SHORTLIST } from "@/lib/shortlist/logic";
import { useShortlist } from "@/lib/shortlist/store";

/**
 * Header link "Shortlist 0/3": a bookmark icon that fills with gold once something is saved, and the count.
 * The word is visually hidden (the icon and the count carry it) but stays in the accessible name. Below
 * 700px only the icon shows. The count comes from this browser, so the server HTML always says 0.
 */
export function ShortlistCounter({ href, label }: { href: string; label: string }) {
  const n = useShortlist().length;
  return (
    <Link href={href} className="hdr-chip" data-n={n > 0 ? n : undefined}>
      <BookmarkIcon width={20} height={20} strokeWidth={1.5} />
      <span className="cnt">
        <span className="hdr-chip-label">{label} </span>
        <b>
          {n}/{MAX_SHORTLIST}
        </b>
      </span>
    </Link>
  );
}

/** Small number over the phone tab bar's shortlist icon; nothing is drawn while the list is empty. */
export function ShortlistBadge({ template }: { template: string }) {
  const n = useShortlist().length;
  if (n === 0) return null;
  return (
    <>
      <b className="tab-badge" aria-hidden="true">
        {n}
      </b>
      <span className="sr-only">{template.replace("{n}", String(n))}</span>
    </>
  );
}
