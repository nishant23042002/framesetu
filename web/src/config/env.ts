/**
 * Environment variables, checked once with Zod. Server code only: do not import this file from a
 * Client Component (the browser would not see APP_ENV and would fall back to the default).
 *
 * Every variable is documented in .env.example.
 *
 * APP_ENV decides what is allowed:
 *   local       developer machine: style guide, dev inbox, demo data allowed
 *   staging     the client demo: style guide and demo data allowed, every page noindex
 *   production  the real site: no style guide, no demo data, indexable
 * When APP_ENV is missing, a production build defaults to "production" (the safe side).
 */
import { z } from "zod";

const appEnvDefault = process.env.NODE_ENV === "production" ? "production" : "local";

const schema = z.object({
  APP_ENV: z.enum(["local", "staging", "production"]).default(appEnvDefault),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
});

export type AppEnv = z.infer<typeof schema>["APP_ENV"];

const parsed = schema.parse({
  APP_ENV: process.env.APP_ENV || undefined,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
});

export const env = parsed;
export const isProduction = parsed.APP_ENV === "production";
/** True where developer-only pages (style guide) and demo data are allowed. */
export const isDevLike = !isProduction;
