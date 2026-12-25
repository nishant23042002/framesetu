"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { currentSection, type NavIcon, type StudioSection } from "./sections";

const ICONS: Record<NavIcon, React.ReactNode> = {
  home: <path d="M4 10.5L12 4l8 6.5V20h-5v-6H9v6H4z" />,
  page: (
    <>
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
      <path d="M4.5 9h15M8 13h8M8 16.5h5" />
    </>
  ),
  photos: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M20.5 16L15 11l-8 8" />
    </>
  ),
  enquiries: <path d="M4 5h16v11.5H10L5.5 20v-3.5H4zM8 9.5h8M8 12.5h5" />,
  plan: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2.5" />
      <path d="M3.5 10h17M7 14.5h3" />
    </>
  ),
};

/**
 * One navigation for every screen size: a list at the side on a computer, a bar along the bottom on a phone.
 * The marker behind the current place slides to the next one, so it is clear where you went.
 */
export function StudioNav({ sections, label }: { sections: StudioSection[]; label: string }) {
  const at = currentSection(sections, usePathname());
  return (
    <nav className="st-nav" aria-label={label} style={{ "--at": at } as React.CSSProperties}>
      <span className="st-nav-mark" aria-hidden="true" />
      {sections.map((s, i) => (
        <Link key={s.href} href={s.href} aria-current={i === at ? "page" : undefined}>
          <span className="st-nav-ico">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              {ICONS[s.icon]}
            </svg>
          </span>
          <span>{s.label}</span>
          {s.badge ? (
            <em>
              {s.badge}
              <span className="sr-only"> need you</span>
            </em>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
