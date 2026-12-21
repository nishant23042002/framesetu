/**
 * pnpm db:purge-demo
 *
 * Removes every flagged demo creator and demo sign-in account (is_demo = true) by calling the database
 * function public.purge_demo_data() with the server key. Run it before launch, and on any database
 * that should not hold demo data. Safe to run twice.
 *
 * Against a database that is not on this computer it asks for --yes first, and names the address.
 */
import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error(
    "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are needed (web/.env.local). Run `pnpm dev:setup`.",
  );
  process.exit(1);
}

const host = new URL(url).hostname;
const isLocal = host === "localhost" || host === "127.0.0.1" || host === "::1";
if (!isLocal && !process.argv.includes("--yes")) {
  console.error(
    `This would delete all demo data on ${host}, not on this computer. Run again with --yes if that is what you want.`,
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const { data, error } = await supabase.rpc("purge_demo_data");
if (error) {
  console.error(`Purge failed: ${error.message}`);
  process.exit(1);
}
console.log(`Demo data removed from ${host}:`, JSON.stringify(data));
if ((data as { demo_rows_remaining?: number } | null)?.demo_rows_remaining) {
  console.error("Some demo rows are still there. Check the database.");
  process.exit(1);
}
