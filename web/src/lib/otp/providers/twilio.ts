import { DeliveryError, type OtpMessage, type SmsProvider } from "../provider";
import { renderTemplate, type TwilioConfig } from "../sms-config";

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

const TIMEOUT_MS = 6000;

/**
 * Delivers a sign-in code through Twilio's Messages API (POST /2010-04-01/Accounts/{sid}/Messages.json).
 * The code and the number are never written to a log or into an error message. A code is only worth sending
 * for as long as it is valid, so the message is allowed to wait in Twilio's queue for 5 minutes at most.
 *
 * Twilio's own error numbers decide what to tell the person: a number that is not valid or has opted out
 * is not worth retrying; a busy or unreachable Twilio is.
 */
export class TwilioSms implements SmsProvider {
  readonly id = "twilio";

  constructor(
    private readonly config: TwilioConfig,
    private readonly doFetch: FetchLike = fetch,
  ) {}

  async send(message: OtpMessage): Promise<void> {
    const { accountSid, authToken, messagingServiceSid, from } = this.config;
    const form = new URLSearchParams({
      To: message.phone,
      Body: renderTemplate(this.config.template, message.code),
      ValidityPeriod: "300",
    });
    if (messagingServiceSid) form.set("MessagingServiceSid", messagingServiceSid);
    else if (from) form.set("From", from);

    let response: Response;
    try {
      response = await this.doFetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new DeliveryError("The SMS company could not be reached", true);
    }

    if (response.ok) return;

    let code: number | undefined;
    try {
      code = ((await response.json()) as { code?: number }).code;
    } catch {
      /* no readable body */
    }
    if (response.status === 429 || response.status >= 500) throw new DeliveryError("The SMS company is busy. Try again in a moment", true);
    if (code === 21211 || code === 21614) throw new DeliveryError("That mobile number cannot receive text messages", false);
    if (code === 21610) throw new DeliveryError("That number has stopped text messages from us", false);
    if (response.status === 401 || response.status === 403) throw new DeliveryError("The SMS company refused our account details", false);
    throw new DeliveryError("The SMS company refused the message", false);
  }
}
