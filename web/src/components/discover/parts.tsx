import Link from "next/link";
import { useId, type ReactNode } from "react";
import { CreatorCards } from "@/components/home/CreatorCards";
import { Crumbs, type Crumb } from "@/components/layout/Crumbs";
import { localizedPath, type Locale } from "@/i18n/config";
import { creatorHref } from "@/lib/catalog/filter";
import type { Listing } from "@/lib/catalog/types";

/** The pieces the browsing pages are built from, so they look and behave the same. */

export function PageHead({ crumbs, title, sub }: { crumbs: Crumb[]; title: string; sub?: string }) {
  return (
    <header className="dv-head">
      <Crumbs items={crumbs} />
      <h1>{title}</h1>
      {sub ? <p>{sub}</p> : null}
    </header>
  );
}

/** `href` null: the choice has nothing behind it and cannot be chosen. */
export type Chip = { label: string; href: string | null; count?: number; on?: boolean };

export function ChipList({ chips, labelledBy }: { chips: Chip[]; labelledBy?: string }) {
  return (
    <ul className="dv-chips" aria-labelledby={labelledBy}>
      {chips.map((chip) => {
        const inside = (
          <>
            {chip.label}
            {chip.count !== undefined ? <b>{chip.count}</b> : null}
          </>
        );
        return (
          <li key={chip.label}>
            {chip.href ? (
              <Link className="dv-chip" href={chip.href} scroll={false} prefetch={false} aria-current={chip.on ? "true" : undefined}>
                {inside}
              </Link>
            ) : (
              <span className="dv-chip">{inside}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** One question ("Style") and its choices. */
export function ChipRow({ label, chips }: { label: string; chips: Chip[] }) {
  const id = useId();
  return (
    <div className="dv-row">
      <p id={id}>{label}</p>
      <ChipList chips={chips} labelledBy={id} />
    </div>
  );
}

export function Creators({
  listings,
  locale,
  labelledBy,
  empty,
}: {
  listings: Listing[];
  locale: Locale;
  labelledBy: string;
  empty: { title: string; text: string; action?: { href: string; label: string } };
}) {
  if (listings.length === 0)
    return (
      <div className="dv-empty">
        <h3>{empty.title}</h3>
        <p>{empty.text}</p>
        {empty.action ? (
          <Link className="dv-btn" href={empty.action.href}>
            {empty.action.label}
          </Link>
        ) : null}
      </div>
    );
  return (
    <CreatorCards
      creators={listings.map((l) => l.card)}
      hrefFor={(c) => localizedPath(locale, creatorHref(c))}
      layout="list"
      labelledBy={labelledBy}
    />
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="dv-sec" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}
