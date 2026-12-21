import { env, isProduction } from "@/config/env";

export type SmsProviderChoice = "dev-outbox" | "email-code" | "none";

/**
 * Which delivery is really in use. The developer outbox and the email-on-file stand-in are for
 * development and staging only: in production they count as "none" however the variable is set, so a
 * production site can never hand out codes through them and the sign-in page does not offer a mobile
 * code that cannot arrive. With nothing set, development and staging use the outbox and production
 * uses none. A real SMS provider will be added here once the owner chooses one (PLACEHOLDERS.md,
 * provider.sms).
 */
export function effectiveSmsProvider(
  appIsProduction: boolean,
  configured: SmsProviderChoice | undefined,
): SmsProviderChoice {
  if (appIsProduction) return "none";
  return configured ?? "dev-outbox";
}

export function currentSmsProvider(): SmsProviderChoice {
  return effectiveSmsProvider(isProduction, env.SMS_PROVIDER);
}

/**
 * Which ways of signing in the sign-in page offers. Email codes always work (Supabase sends them
 * itself). A mobile code needs a delivery, and in production nothing provides one yet.
 */
export function availableChannels(): { phone: boolean; email: boolean } {
  return { phone: currentSmsProvider() !== "none", email: true };
}
