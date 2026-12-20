"use client";

import { useLayoutEffect } from "react";
import { MoonIcon, SunIcon } from "@/components/ui/icons";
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

/**
 * Round 44px button. It keeps no React state: the label and the icon change with CSS (the dark:
 * variant follows data-theme on <html>), so the server HTML is always right and nothing flickers.
 */
export function ThemeToggle({ toDarkLabel, toLightLabel }: { toDarkLabel: string; toLightLabel: string }) {
  // In development React's Strict Mode remount clears attributes the inline script set; put it back.
  useLayoutEffect(() => {
    const saved = stored();
    if (saved) apply(saved);
  }, []);

  function toggle() {
    const next: Theme = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* private mode: the choice lasts for this visit only */
    }
    apply(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex size-11 items-center justify-center rounded-full border border-line text-ink transition-colors duration-200 hover:border-bracket"
    >
      <span className="sr-only dark:hidden">{toDarkLabel}</span>
      <span className="sr-only hidden dark:inline">{toLightLabel}</span>
      <MoonIcon className="dark:hidden" />
      <SunIcon className="hidden dark:block" />
    </button>
  );
}
