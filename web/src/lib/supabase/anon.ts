import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "@/config/env";
import type { Database } from "./database.types";

/**
 * A visitor-level client that keeps no session. The sign-in actions use it to ask Supabase Auth for a
 * code and to check one; the session it returns is then written to HTTP-only cookies by
 * src/lib/auth/session.ts, with a lifetime that depends on the person's roles.
 */
export function createAnonSupabase() {
  const { url, anonKey } = requireSupabaseEnv();
  return createClient<Database>(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
