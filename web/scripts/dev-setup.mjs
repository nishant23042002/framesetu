/**
 * pnpm dev:setup
 *
 * Prepares the two git-ignored local env files, in two steps that can be run again at any time:
 *
 *   1. Makes a random secret for the "Send SMS" hook and writes it to supabase/.env (read by the
 *      Supabase stack) and web/.env.local (read by the web app). Nothing is committed.
 *   2. If the local Supabase stack is running, copies its address and keys into web/.env.local.
 *
 * Existing values are kept, never overwritten (delete the line to get a fresh one).
 * Run it before the first "pnpm db:start", and once more after the stack is up.
 */
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const webDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = join(webDir, "..");
const supabaseEnvPath = join(repoDir, "supabase", ".env");
const webEnvPath = join(webDir, ".env.local");

function parseEnv(text) {
  const out = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) out.set(m[1], m[2]);
  }
  return out;
}

function readEnv(path) {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

/** Adds KEY=value lines that are missing. Returns the names that were added. */
function ensure(path, entries) {
  let text = readEnv(path);
  const have = parseEnv(text);
  const added = [];
  for (const [key, value] of entries) {
    if (have.has(key) && have.get(key) !== "") continue;
    if (text && !text.endsWith("\n")) text += "\n";
    text += `${key}=${value}\n`;
    added.push(key);
  }
  if (added.length) writeFileSync(path, text);
  return added;
}

// Step 1: the hook secret, in the format Supabase expects ("v1,whsec_" and base64).
const existing = parseEnv(readEnv(supabaseEnvPath)).get("SEND_SMS_HOOK_SECRET");
const secret = existing || `v1,whsec_${randomBytes(32).toString("base64")}`;
const addedSupabase = ensure(supabaseEnvPath, [["SEND_SMS_HOOK_SECRET", secret]]);
const addedWeb1 = ensure(webEnvPath, [
  ["APP_ENV", "local"],
  ["SEND_SMS_HOOK_SECRET", secret],
  ["SMS_PROVIDER", "dev-outbox"],
]);
console.log(
  `supabase/.env: ${addedSupabase.length ? `added ${addedSupabase.join(", ")}` : "already complete"}`,
);
console.log(`web/.env.local: ${addedWeb1.length ? `added ${addedWeb1.join(", ")}` : "already complete"}`);

// Step 2: the stack's address and keys, if it is running.
try {
  const cli = join(webDir, "node_modules", "supabase", "dist", "supabase.js");
  const raw = execFileSync(process.execPath, [cli, "status", "--workdir", repoDir, "-o", "env"], {
    cwd: webDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const status = parseEnv(raw.replace(/"/g, ""));
  const url = status.get("API_URL");
  const anon = status.get("ANON_KEY") || status.get("PUBLISHABLE_KEY");
  const service = status.get("SERVICE_ROLE_KEY") || status.get("SECRET_KEY");
  if (!url || !anon || !service) throw new Error("status did not list the keys");
  const added = ensure(webEnvPath, [
    ["NEXT_PUBLIC_SUPABASE_URL", url],
    ["NEXT_PUBLIC_SUPABASE_ANON_KEY", anon],
    ["SUPABASE_SERVICE_ROLE_KEY", service],
  ]);
  console.log(
    `web/.env.local: ${added.length ? `added ${added.join(", ")} from the running stack` : "stack keys already present"}`,
  );
} catch {
  console.log("The local Supabase stack is not running yet, so its keys were not copied.");
  console.log("Run `pnpm db:start`, then `pnpm dev:setup` once more.");
}
