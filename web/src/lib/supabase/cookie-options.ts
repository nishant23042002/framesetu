/**
 * Options for every cookie the app sets about a sign-in: HTTP-only (scripts in the page cannot read
 * it), SameSite=Lax, and secure (HTTPS only) in production. Plain code with no server-only imports,
 * so the proxy and the server helpers share it.
 */
const secureByDefault =
  (process.env.APP_ENV || (process.env.NODE_ENV === "production" ? "production" : "local")) === "production";

export function authCookieOptions(maxAgeSeconds?: number, secure = secureByDefault) {
  return {
    path: "/",
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    ...(maxAgeSeconds !== undefined ? { maxAge: maxAgeSeconds } : {}),
  };
}

/** The cookie that holds the absolute end of a sign-in (seconds since 1970). See src/lib/auth/session.ts. */
export const SESSION_UNTIL_COOKIE = "fs_session_until";

/** Supabase's own session cookies: sb-<project>-auth-token, split in pieces (.0, .1) when long. */
export function isSupabaseAuthCookie(name: string): boolean {
  return /^sb-.+-auth-token(\.\d+)?$/.test(name);
}

const DAY_SECONDS = 86_400;

/**
 * How long a session cookie should live when the Supabase library writes it. The library always asks
 * for its own 400 days, so the app decides instead:
 *   - a removal (maxAge 0) stays a removal;
 *   - at sign-in the caller says how long (30 days or 12 hours, by role);
 *   - after that, the cookie lives until the session's recorded end time (SESSION_UNTIL_COOKIE);
 *   - with no end time known, 30 days at most.
 */
export function effectiveCookieMaxAge(input: {
  requested: number | undefined;
  explicit?: number;
  untilCookie?: string;
  nowSeconds: number;
}): number {
  if (input.requested === 0) return 0;
  if (input.explicit !== undefined) return input.explicit;
  const until = Number(input.untilCookie);
  if (Number.isFinite(until) && until > input.nowSeconds) return until - input.nowSeconds;
  return Math.min(input.requested ?? 30 * DAY_SECONDS, 30 * DAY_SECONDS);
}
