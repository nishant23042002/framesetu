/**
 * Languages. English ships first; Marathi (mr) and Hindi (hi) come in Phase 3 and need Devanagari
 * fonts (Noto Sans Devanagari for text, Tiro Devanagari or Noto Serif Devanagari for headlines).
 * To switch a language on: add it to `locales`, add messages/<code>.json, add it to the loaders in
 * messages.ts and to the proxy (src/proxy.ts reads `locales` and `defaultLocale` from here).
 *
 * URLs: the default language has no prefix ("/about"); others are prefixed ("/mr/about").
 */
export const locales = ["en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function isLocale(value: string | undefined): value is Locale {
  return value !== undefined && (locales as readonly string[]).includes(value);
}

/** Adds the language prefix to a path. Keeps a "#hash" or "?query" part intact. */
export function localizedPath(locale: Locale, path: string): string {
  if (locale === defaultLocale) return path;
  const cut = path.search(/[?#]/);
  const pathname = cut === -1 ? path : path.slice(0, cut);
  const rest = cut === -1 ? "" : path.slice(cut);
  const base = pathname === "/" ? "" : pathname;
  return `/${locale}${base}${rest}` || `/${locale}`;
}
