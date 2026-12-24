import "server-only";
import { currentSmsProvider } from "./channels";
import { DeliveryError, type SmsProvider } from "./provider";
import { DevOutbox } from "./providers/dev-outbox";
import { EmailCode } from "./providers/email-code";
import { HttpGatewaySms } from "./providers/http-gateway";
import { TwilioSms } from "./providers/twilio";
import { readGatewayConfig, readTwilioConfig } from "./sms-config";
import { OutboxEmailSender, SupabaseOutboxStore } from "./stores";

/**
 * Chooses the SmsProvider from SMS_PROVIDER (web/.env.example), through effectiveSmsProvider():
 *
 *   dev-outbox  codes appear on /dev/outbox            (local and staging only; the default there)
 *   email-code  codes go to the email on file; the "email" is shown on /dev/outbox until the real
 *               Mailer exists in M4a                    (local and staging only)
 *   twilio      Twilio's Messages API                   (works in production once its settings are complete)
 *   gateway     any Indian SMS gateway, described in settings, no new code   (same)
 *   none        no delivery is connected; sending a code fails with a clear error
 *               (production until a real provider is set up and complete)
 *
 * The real ones need the owner's accounts and the telecom DLT registration (PLACEHOLDERS.md, provider.sms,
 * docs/MESSAGING-PAPERWORK-CHECKLIST.md). Nothing here signs up for anything.
 */
export function getSmsProvider(): SmsProvider {
  const choice = currentSmsProvider();
  const store = new SupabaseOutboxStore();

  switch (choice) {
    case "dev-outbox":
      return new DevOutbox(store, { isProduction: false });
    case "email-code":
      return new EmailCode(new OutboxEmailSender(store));
    case "twilio": {
      const config = readTwilioConfig(process.env);
      if (!config) throw new DeliveryError("The Twilio settings are incomplete", false);
      return new TwilioSms(config);
    }
    case "gateway": {
      const config = readGatewayConfig(process.env);
      if (!config) throw new DeliveryError("The SMS gateway settings are incomplete", false);
      return new HttpGatewaySms(config);
    }
    case "none":
      throw new DeliveryError("No SMS provider is connected yet (PLACEHOLDERS.md, provider.sms)", false);
  }
}
