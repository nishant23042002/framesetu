/** First tab stop on every page: jumps over the header to the main content. */
export function SkipLink({ label }: { label: string }) {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[130] focus:rounded-full focus:bg-btn focus:px-5 focus:py-3 focus:text-btn-fg"
    >
      {label}
    </a>
  );
}
