import { env, isProduction } from "@/config/env";
import { realProviderReady } from "./sms-config";

export type SmsProviderChoice = "dev-outbox" | "email-code" | "twilio" | "gateway" | "none";

/**
 * Which delivery is really in use. The developer outbox and the email-on-file stand-in are for
 * development and staging only: in production they count as "none" however the variable is set, so a
 * production site can never hand out codes through them and the sign-in page does not offer a mobile
 * code that cannot arrive. With nothing set, development and staging use the outbox and production
 * uses none. The real companies ("twilio" and "gateway", see sms-config.ts) are the only choices that work
 * in production, and only once every setting they need is present: a half-configured provider counts as
 * "none", so the sign-in page never offers a mobile code that cannot arrive.
 */
export function effectiveSmsProvider(
  appIsProduction: boolean,
  configured: SmsProviderChoice | undefined,
  realProviderReady = false,
): SmsProviderChoice {
  if (configured === "twilio" || configured === "gateway") return realProviderReady ? configured : "none";
  if (appIsProduction) return "none";
  return configured ?? "dev-outbox";
}

export function currentSmsProvider(): SmsProviderChoice {
  return effectiveSmsProvider(isProduction, env.SMS_PROVIDER, realProviderReady(env.SMS_PROVIDER, process.env));
}

/**
 * Which ways of signing in the sign-in page offers. Email codes always work (Supabase sends them
 * itself). A mobile code needs a delivery, so it is offered only when one is connected and complete.
 */
export function availableChannels(): { phone: boolean; email: boolean } {
  return { phone: currentSmsProvider() !== "none", email: true };
}
