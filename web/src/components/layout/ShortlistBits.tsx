"use client";

import Link from "next/link";
import { MAX_SHORTLIST } from "@/lib/shortlist/logic";
import { useShortlist } from "@/lib/shortlist/store";

/** Header link "Shortlist 0/3". The count comes from this browser, so the server HTML always says 0. */
export function ShortlistCounter({ href, label }: { href: string; label: string }) {
  const n = useShortlist().length;
  return (
    <Link
      href={href}
      className="hidden min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm sm:inline-flex"
    >
      {label}{" "}
      <b className="font-semibold text-accent">
        {n}/{MAX_SHORTLIST}
      </b>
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
