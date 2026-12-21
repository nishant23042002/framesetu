import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireServiceRoleKey, requireSupabaseEnv } from "@/config/env";
import type { Database } from "./database.types";

/**
 * The privileged Supabase client. It uses the service key, which skips the database security rules,
 * so it is used only for the jobs the server must do for itself: the sign-in hook, rate limits, the
 * developer outbox, demo purge and (later) photo processing, reports and verification files.
 * It never holds a person's session, and this file can only be imported by server code.
 */
export function createAdminSupabase() {
  const { url } = requireSupabaseEnv();
  return createClient<Database>(url, requireServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
