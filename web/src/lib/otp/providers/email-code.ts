import { DeliveryError, type EmailSender, type OtpMessage, type SmsProvider } from "../provider";
import { OTP_RULES } from "../rules";

/**
 * The fallback while no SMS company is connected: the code goes to the email address on file for the
 * person instead of to their phone. It needs an address, so a person without one gets a clear error
 * and is offered the email sign-in on the sign-in page instead.
 */
export class EmailCode implements SmsProvider {
  readonly id = "email-code";

  constructor(private readonly sender: EmailSender) {}

  async send(message: OtpMessage): Promise<void> {
    if (!message.email) {
      throw new DeliveryError(
        "No email address is saved for this number, so the code cannot be emailed",
        false,
      );
    }
    await this.sender.send({
      to: message.email,
      subject: "Your FRAMESETU sign-in code",
      text:
        `Your sign-in code is ${message.code}\n\n` +
        `It works for ${OTP_RULES.validMinutes} minutes. If you did not ask for it, you can ignore this email.`,
    });
  }
}
