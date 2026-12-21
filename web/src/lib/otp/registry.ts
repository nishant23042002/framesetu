import "server-only";
import { currentSmsProvider } from "./channels";
import { DeliveryError, type SmsProvider } from "./provider";
import { DevOutbox } from "./providers/dev-outbox";
import { EmailCode } from "./providers/email-code";
import { OutboxEmailSender, SupabaseOutboxStore } from "./stores";

/**
 * Chooses the SmsProvider from SMS_PROVIDER (web/.env.example), through effectiveSmsProvider():
 *
 *   dev-outbox  codes appear on /dev/outbox            (local and staging only; the default there)
 *   email-code  codes go to the email on file; the "email" is shown on /dev/outbox until the real
 *               Mailer exists in M4a                    (local and staging only)
 *   none        no delivery is connected; sending a code fails with a clear error
 *               (always the case in production for now)
 *
 * A real SMS provider is added here after the owner chooses one (PLACEHOLDERS.md, provider.sms):
 * one new class that implements SmsProvider, and one new case below.
 */
export function getSmsProvider(): SmsProvider {
  const choice = currentSmsProvider();
  const store = new SupabaseOutboxStore();

  switch (choice) {
    case "dev-outbox":
      return new DevOutbox(store, { isProduction: false });
    case "email-code":
      return new EmailCode(new OutboxEmailSender(store));
    case "none":
      throw new DeliveryError("No SMS provider is connected yet (PLACEHOLDERS.md, provider.sms)", false);
  }
}
