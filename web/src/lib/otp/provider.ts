/**
 * How a sign-in code reaches a person. Supabase asks our /api/hooks/send-sms route to deliver every
 * phone code; the route hands the code to one SmsProvider. Swapping the delivery means writing one
 * class that implements this interface and naming it in src/lib/otp/registry.ts: nothing else changes.
 *
 * Implementations today (none is a real SMS company; the owner decides that later and any paid
 * provider needs a registered business entity first, see PLACEHOLDERS.md "provider.sms"):
 *   DevOutbox   writes the code to a database table that the developer-only page /dev/outbox shows
 *   EmailCode   sends the code to the email address on file instead of an SMS
 */
export type OtpMessage = {
  /** The mobile number the code was requested for, E.164 ("+919876543210"). */
  phone: string;
  /** The digits to deliver. Never logged. */
  code: string;
  /** An email address on file for this person, if any (used by EmailCode). */
  email?: string | null;
};

export interface SmsProvider {
  /** Short name used in logs and settings, for example "dev-outbox". */
  readonly id: string;
  send(message: OtpMessage): Promise<void>;
}

/** The provider cannot deliver this message, with a reason a person can act on. */
export class DeliveryError extends Error {
  constructor(
    message: string,
    /** True when retrying later may work; false when the person must do something else. */
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "DeliveryError";
  }
}

/** Where DevOutbox writes. A table in production-free environments; a fake in unit tests. */
export interface OutboxStore {
  add(entry: { channel: "sms" | "email"; recipient: string; code: string; message: string }): Promise<void>;
}

/** The email side of EmailCode. The real sender (Resend) arrives with the Mailer in M4a. */
export interface EmailSender {
  send(email: { to: string; subject: string; text: string }): Promise<void>;
}
