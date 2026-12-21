import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/**
 * The browser's Supabase client. It holds only the public (anon) key, so it can read what a visitor
 * may read (the public views) and nothing else: the security rules in the database decide that.
 *
 * Sign-in does not use it. Sign-in happens in server actions and the session cookie is HTTP-only, so
 * this client stays a visitor. The two NEXT_PUBLIC_ variables are written out in full so Next.js can
 * place their values in the browser build.
 */
export function createBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are missing (web/.env.example).",
    );
  }
  return createBrowserClient<Database>(url, anonKey);
}
