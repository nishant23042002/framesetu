/**
 * Environment variables, checked once with Zod. Server code only: do not import this file from a
 * Client Component (the browser would not see APP_ENV and would fall back to the default).
 *
 * Every variable is documented in .env.example.
 *
 * APP_ENV decides what is allowed:
 *   local       developer machine: style guide, dev inbox, Dev button, demo data allowed
 *   staging     the client demo, a public address: demo data allowed, every page noindex, no developer tools
 *   production  the real site: no style guide, no dev inbox, no demo data, indexable
 * When APP_ENV is missing, a production build defaults to "production" (the safe side).
 *
 * The Supabase variables are optional here so the app still builds without a database (for example on
 * a machine that has only run `pnpm install`). Code that needs them calls requireSupabaseEnv(), which
 * says clearly what is missing.
 */
import { z } from "zod";

const appEnvDefault = process.env.NODE_ENV === "production" ? "production" : "local";

const emptyToUndefined = (value: string | undefined) => (value === "" ? undefined : value);

const schema = z.object({
  APP_ENV: z.enum(["local", "staging", "production"]).default(appEnvDefault),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  SEND_SMS_HOOK_SECRET: z.string().min(20).optional(),
  /** Which SmsProvider delivers sign-in codes. See src/lib/otp/registry.ts. */
  SMS_PROVIDER: z.enum(["dev-outbox", "email-code", "twilio", "gateway", "none"]).optional(),
  /** Razorpay keys for the creator subscription. Both needed; without them production takes no payments. */
  RAZORPAY_KEY_ID: z.string().min(8).optional(),
  RAZORPAY_KEY_SECRET: z.string().min(8).optional(),
});

export type AppEnv = z.infer<typeof schema>["APP_ENV"];

const parsed = schema.parse({
  APP_ENV: emptyToUndefined(process.env.APP_ENV),
  NEXT_PUBLIC_SITE_URL: emptyToUndefined(process.env.NEXT_PUBLIC_SITE_URL),
  NEXT_PUBLIC_SUPABASE_URL: emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: emptyToUndefined(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  SUPABASE_SERVICE_ROLE_KEY: emptyToUndefined(process.env.SUPABASE_SERVICE_ROLE_KEY),
  SEND_SMS_HOOK_SECRET: emptyToUndefined(process.env.SEND_SMS_HOOK_SECRET),
  SMS_PROVIDER: emptyToUndefined(process.env.SMS_PROVIDER),
  RAZORPAY_KEY_ID: emptyToUndefined(process.env.RAZORPAY_KEY_ID),
  RAZORPAY_KEY_SECRET: emptyToUndefined(process.env.RAZORPAY_KEY_SECRET),
});

export const env = parsed;
export const isProduction = parsed.APP_ENV === "production";
/** True where demo data and test numbers are allowed: a developer's computer and staging. */
export const isDevLike = !isProduction;
/**
 * Developer tools (the Dev button and its test accounts, the /dev pages) are for a developer's own computer only.
 * Staging is reachable by anyone, so it does not get them.
 */
export const devToolsOn = parsed.APP_ENV === "local";

/** The Supabase address and public key. Throws a plain message when they are not set. */
export function requireSupabaseEnv(): { url: string; anonKey: string } {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not set up: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are missing. " +
        "Run `pnpm db:start` and then `pnpm dev:setup` (see web/.env.example).",
    );
  }
  return { url, anonKey };
}

/** The privileged server key. Server code only; it must never reach the browser. */
export function requireServiceRoleKey(): string {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing. Run `pnpm dev:setup` (see web/.env.example).");
  }
  return key;
}
