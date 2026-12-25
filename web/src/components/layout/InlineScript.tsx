"use client";

/**
 * A script that must run while the page is still being read, before React starts (the saved light or dark
 * choice). It runs from the server's HTML. When React draws the same element again in the browser it is marked
 * as plain text, because a script created there never runs and React warns about it.
 * Follows node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
