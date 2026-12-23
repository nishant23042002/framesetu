"use client";

import { useId, useLayoutEffect, type MouseEvent } from "react";
import { THEME_COLOR, THEME_STORAGE_KEY } from "./theme";

type Theme = "light" | "dark";

function apply(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
}

function stored(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void>; finished: Promise<void> };
};

/** How long the new theme takes to spread across the screen, and how wide the soft edge of that circle is. */
const SPREAD_MS = 900;
const FEATHER_PX = 170;
const SPREAD_EASING = "cubic-bezier(0.45, 0, 0.15, 1)";

/**
 * The picture on the button: a sun that becomes a crescent moon with two stars (and back). It draws the
 * theme the page is in now, and the CSS in header.css morphs it when the theme attribute on <html> changes.
 */
function ThemeIcon() {
  const mask = `th-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg
      className="theme-svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <mask id={mask} maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36">
        <rect x="-6" y="-6" width="36" height="36" fill="#fff" stroke="none" />
        <circle className="cut" r="6.4" fill="#000" stroke="none" />
      </mask>
      <g className="rays">
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1="12" y1="2.4" x2="12" y2="4.3" transform={`rotate(${i * 45} 12 12)`} />
        ))}
      </g>
      <circle className="core" cx="12" cy="12" fill="currentColor" stroke="none" mask={`url(#${mask})`} />
      <path
        className="star a"
        d="M18.6 3.4l.55 1.55 1.55.55-1.55.55-.55 1.55-.55-1.55-1.55-.55 1.55-.55z"
        fill="currentColor"
        stroke="none"
      />
      <path
        className="star b"
        d="M21 11.2l.38 1.05 1.05.38-1.05.38-.38 1.05-.38-1.05-1.05-.38 1.05-.38z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

/**
 * Round 44px button in the header. It keeps no React state: the label and the picture change with CSS
 * (the dark: variant and the data-theme rules follow the attribute on <html>), so the server HTML is
 * always right and nothing flickers.
 *
 * Changing the theme is one smooth move. Everything else stops animating for the moment (so no colour is
 * caught half way), and where the browser supports view transitions (and motion is allowed) the new
 * theme spreads out of the button as a circle with a soft edge, and the picture on the button morphs
 * at the same time. Elsewhere it simply switches.
 */
export function ThemeToggle({
  toDarkLabel,
  toLightLabel,
  className = "hdr-ico",
}: {
  toDarkLabel: string;
  toLightLabel: string;
  className?: string;
}) {
  // In development React's Strict Mode remount clears attributes the inline script set; put it back.
  useLayoutEffect(() => {
    const saved = stored();
    if (saved) apply(saved);
  }, []);

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    const next: Theme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* private mode: the choice lasts for this visit only */
    }

    const doc = document as ViewTransitionDocument;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Hold every other transition still while the theme changes, and let them go two frames after.
    root.setAttribute("data-theme-switching", "");
    const settle = () =>
      requestAnimationFrame(() => requestAnimationFrame(() => root.removeAttribute("data-theme-switching")));

    if (!doc.startViewTransition || calm) {
      apply(next);
      settle();
      return;
    }

    const box = event.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const soft = CSS.supports("mask-image", "radial-gradient(circle, #000, transparent)");

    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-feather", `${FEATHER_PX}px`);
    if (soft) root.setAttribute("data-vt-soft", "");

    const transition = doc.startViewTransition(() => apply(next));
    transition.ready
      .then(() => {
        const timing = { duration: SPREAD_MS, easing: SPREAD_EASING, fill: "forwards" } as const;
        if (soft) {
          root.animate([{ "--vt-r": "0px" }, { "--vt-r": `${reach + FEATHER_PX}px` }], {
            ...timing,
            pseudoElement: "::view-transition-new(root)",
          });
        } else {
          root.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
            { ...timing, pseudoElement: "::view-transition-new(root)" },
          );
        }
      })
      .catch(() => {
        /* the transition was skipped; the theme is already applied */
      });
    transition.finished
      .catch(() => {
        /* skipped: nothing to clean but the same steps below */
      })
      .finally(() => {
        root.removeAttribute("data-vt-soft");
        root.style.removeProperty("--vt-x");
        root.style.removeProperty("--vt-y");
        root.style.removeProperty("--vt-feather");
        settle();
      });
  }

  return (
    <button type="button" onClick={toggle} className={className}>
      <span className="sr-only dark:hidden">{toDarkLabel}</span>
      <span className="sr-only hidden dark:inline">{toLightLabel}</span>
      <span className="hdr-theme-ico">
        <ThemeIcon />
      </span>
    </button>
  );
}
