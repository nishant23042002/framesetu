/**
 * Where to send a person after they sign in. The address comes from the URL (?next=), so it is checked:
 * only a path on this site is allowed. Anything else (another site, a protocol-relative "//", a
 * backslash trick, an API address) becomes the home page.
 */
export function safeNextPath(input: string | null | undefined, fallback = "/"): string {
  if (!input || input.length > 300) return fallback;
  if (!input.startsWith("/") || input.startsWith("//") || input.includes("\\")) return fallback;
  // No control characters, and nothing that parses to another origin.
  if (/[\u0000-\u001f\u007f]/.test(input)) return fallback;
  try {
    const url = new URL(input, "http://placeholder.invalid");
    if (url.origin !== "http://placeholder.invalid") return fallback;
    if (url.pathname.startsWith("/api/")) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
