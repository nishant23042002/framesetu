"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef } from "react";

export type PortalNavItem = { href: string; label: string; badge?: number; group?: string };

/**
 * The navigation of a working area. The current page is marked; a number shows how much is waiting. On a wide screen
 * it is a side rail with headings; on a phone it is one scrolling row, with the current page kept in view.
 */
export function PortalNav({ items, label }: { items: PortalNavItem[]; label: string }) {
  const path = usePathname().replace(/\/$/, "") || "/";
  const root = items[0]?.href;
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const row = nav.current;
    const on = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row || !on || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  }, [path]);

  return (
    <nav ref={nav} className="pt-nav" aria-label={label}>
      {items.map((i, k) => {
        const on = i.href === root ? path === i.href : path === i.href || path.startsWith(`${i.href}/`);
        return (
          <Fragment key={i.href}>
            {i.group && i.group !== items[k - 1]?.group ? <p className="pt-group">{i.group}</p> : null}
            <Link href={i.href} aria-current={on ? "page" : undefined}>
              {i.label}
              {i.badge ? <em>{i.badge}</em> : null}
            </Link>
          </Fragment>
        );
      })}
    </nav>
  );
}
