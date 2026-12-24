"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type PortalNavItem = { href: string; label: string; badge?: number };

/** The navigation of a working area. The current page is marked; a number shows how much is waiting. */
export function PortalNav({ items, label }: { items: PortalNavItem[]; label: string }) {
  const path = usePathname().replace(/\/$/, "") || "/";
  const root = items[0]?.href;
  return (
    <nav className="pt-nav" aria-label={label}>
      {items.map((i) => {
        const on = i.href === root ? path === i.href : path === i.href || path.startsWith(`${i.href}/`);
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}>
            {i.label}
            {i.badge ? <em>{i.badge}</em> : null}
          </Link>
        );
      })}
    </nav>
  );
}
