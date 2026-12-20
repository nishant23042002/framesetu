/**
 * Theme handling shared by the inline head script and the toggle button.
 * Light Editorial is the default (owner's decision 2026-12-20: always start light, remember the
 * visitor's choice). The choice is stored in localStorage, not a cookie, so every page stays
 * cacheable. The inline script sets data-theme before the first paint, so there is no flash.
 */
export const THEME_STORAGE_KEY = "fs-theme";
export const THEME_COLOR = { light: "#F5F6F8", dark: "#0A1226" } as const;

/** Runs in <head> while the HTML is parsed. Must stay tiny and dependency free. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-theme",t);document.addEventListener("DOMContentLoaded",function(){var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="dark"?"${THEME_COLOR.dark}":"${THEME_COLOR.light}")})}}catch(e){}})();`;
