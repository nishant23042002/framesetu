"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";

export type MenuLink = { id: string; label: string; href: string };

/**
 * Menu button and its dropdown for widths where the header links do not fit (below 1210px).
 * The dropdown is positioned against the sticky header, so it sits right under the bar.
 * Escape and a tap outside close it, and a tap on a link closes it. It does not read the page
 * address (a proxy rewrite would make the server and browser values differ).
 */
export function MobileMenu({
  links,
  openLabel,
  closeLabel,
  navLabel,
}: {
  links: MenuLink[];
  openLabel: string;
  closeLabel: string;
  navLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex size-11 items-center justify-center rounded-full border border-line text-ink transition-colors duration-200 hover:border-bracket lg:hidden"
      >
        <span className="sr-only">{open ? closeLabel : openLabel}</span>
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>
      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-60px)] overflow-y-auto border-b border-line bg-surface lg:hidden"
      >
        <nav aria-label={navLabel} className="wrap pt-2 pb-4">
          {links.map((link) => (
            <Link
              key={link.id}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block border-b border-line py-3 text-lg"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
