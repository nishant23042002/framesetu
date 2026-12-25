/**
 * The response headers every page gets, and the stricter ones for the private areas (/admin, /creator and /account).
 * Pure, so the rules are tested. A full Content-Security-Policy is not set yet (the pages rely on small inline
 * scripts for the theme and structured data); the parts of it that cannot break anything are.
 */
const PRIVATE = /^\/(admin|creator|account)(\/|$)/;

export const isPrivateArea = (pathname: string) => PRIVATE.test(pathname);

/**
 * Where a signed-out visitor is sent from a private area: "/admin/photos" -> "/admin/login" (the team's own
 * door), "/creator/photos" -> "/sign-in" (creators use the website's one sign-in). The login page itself and every
 * public page -> null.
 */
export function loginForPrivatePath(pathname: string): "/admin/login" | "/sign-in" | null {
  if (/^\/admin\/login\/?$/.test(pathname)) return null;
  if (/^\/admin(\/|$)/.test(pathname)) return "/admin/login";
  if (/^\/(creator|account)(\/|$)/.test(pathname)) return "/sign-in";
  return null;
}

export function securityHeaders(options: { production: boolean; pathname: string }): Record<string, string> {
  const h: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
  const csp = ["base-uri 'self'", "form-action 'self'", "object-src 'none'"];
  if (options.production) {
    // Nobody may put these pages in a frame, and browsers must always use https.
    h["X-Frame-Options"] = "DENY";
    csp.push("frame-ancestors 'none'");
    h["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  }
  h["Content-Security-Policy"] = csp.join("; ");
  if (isPrivateArea(options.pathname)) {
    // The team's console and the creator area: never stored by a browser or a shared cache, never listed by a search engine.
    h["Cache-Control"] = "private, no-store, max-age=0";
    h["X-Robots-Tag"] = "noindex, nofollow, noarchive";
  }
  return h;
}
