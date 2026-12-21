import "server-only";
import { cookies } from "next/headers";
import { authCookieOptions, SESSION_UNTIL_COOKIE } from "@/lib/supabase/cookie-options";
import { createServerSupabase } from "@/lib/supabase/server";
import { sessionLifetimeSeconds } from "@/lib/otp/rules";

/**
 * Sessions. The browser only ever holds HTTP-only cookies; the lifetime is ours to set:
 *   customer and creator: 30 days on that device
 *   admin, moderator, verifier: 12 hours
 * (Supabase's own session-length setting is a paid-plan feature, to confirm at setup, so the app
 * enforces the lifetime itself: the cookie's life, plus the absolute end time in SESSION_UNTIL_COOKIE
 * that src/proxy.ts checks on every request and refreshes tokens against.)
 */
export async function startSession(
  tokens: { access_token: string; refresh_token: string },
  roles: readonly string[],
): Promise<{ error: string | null }> {
  const maxAge = sessionLifetimeSeconds(roles);
  const supabase = await createServerSupabase({ maxAgeSeconds: maxAge });
  const { error } = await supabase.auth.setSession(tokens);
  if (error) return { error: error.message };

  const until = Math.floor(Date.now() / 1000) + maxAge;
  (await cookies()).set(SESSION_UNTIL_COOKIE, String(until), authCookieOptions(maxAge));
  return { error: null };
}

export async function endSession(): Promise<void> {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  (await cookies()).delete(SESSION_UNTIL_COOKIE);
}
