import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { EmailSender, OutboxStore } from "./provider";

/** Writes outbox rows with the server key. The table refuses inserts in production. */
export class SupabaseOutboxStore implements OutboxStore {
  async add(entry: {
    channel: "sms" | "email";
    recipient: string;
    code: string;
    message: string;
  }): Promise<void> {
    const { error } = await createAdminSupabase().from("dev_outbox").insert(entry);
    if (error) throw new Error(`Could not write to the dev outbox: ${error.message}`);
  }
}

/** Email "sent" into the dev outbox, so a developer can read it. Replaced by the real Mailer in M4a. */
export class OutboxEmailSender implements EmailSender {
  constructor(private readonly store: OutboxStore) {}

  async send(email: { to: string; subject: string; text: string }): Promise<void> {
    const code = /\b(\d{6})\b/.exec(email.text)?.[1] ?? "";
    await this.store.add({
      channel: "email",
      recipient: email.to,
      code,
      message: `${email.subject}\n\n${email.text}`,
    });
  }
}
