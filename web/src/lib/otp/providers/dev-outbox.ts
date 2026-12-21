import { DeliveryError, type OtpMessage, type OutboxStore, type SmsProvider } from "../provider";

/**
 * Development and staging only: instead of sending an SMS it writes the code to the outbox table, and
 * the developer-only page /dev/outbox shows it. It refuses to exist in production: the constructor
 * throws, the page returns 404, and the table refuses inserts when app_settings.environment is production.
 */
export class DevOutbox implements SmsProvider {
  readonly id = "dev-outbox";

  constructor(
    private readonly store: OutboxStore,
    private readonly options: { isProduction: boolean },
  ) {
    if (options.isProduction) {
      throw new DeliveryError("The developer outbox cannot be used in production", false);
    }
  }

  async send(message: OtpMessage): Promise<void> {
    await this.store.add({
      channel: "sms",
      recipient: message.phone,
      code: message.code,
      message: `Your FRAMESETU code is ${message.code}`,
    });
  }
}
