import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "@/config/env";
import { SESSION_UNTIL_COOKIE, authCookieOptions, effectiveCookieMaxAge } from "./cookie-options";
import type { Database } from "./database.types";

/**
 * The server's Supabase client for the current request. It acts as the signed-in person (their
 * cookies), so the database security rules apply to everything it does. Use it in Server Components,
 * Server Actions and Route Handlers.
 *
 * `maxAgeSeconds` sets how long the session cookies live when this client writes them (sign-in and
 * token refresh). Server Components cannot write cookies; there the write is skipped on purpose, and
 * src/proxy.ts keeps the session fresh before the page renders.
 */
export async function createServerSupabase(options: { maxAgeSeconds?: number } = {}) {
  const { url, anonKey } = requireSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookieOptions: authCookieOptions(options.maxAgeSeconds),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          const untilCookie = cookieStore.get(SESSION_UNTIL_COOKIE)?.value;
          for (const { name, value, options: opts } of cookiesToSet) {
            const maxAge = effectiveCookieMaxAge({
              requested: opts.maxAge,
              explicit: options.maxAgeSeconds,
              untilCookie,
              nowSeconds: Math.floor(Date.now() / 1000),
            });
            cookieStore.set(name, value, { ...opts, ...authCookieOptions(), maxAge });
          }
        } catch {
          // Called from a Server Component, which cannot set cookies. The proxy refreshes sessions.
        }
      },
    },
  });
}
