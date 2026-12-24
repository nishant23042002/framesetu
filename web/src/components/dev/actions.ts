"use server";

import { isDevLike } from "@/config/env";
import { createAdminSupabase } from "@/lib/supabase/admin";

export type DevMessage = { id: string; channel: string; to: string; code: string; at: number };

/**
 * Development and staging only: the latest "text messages" and emails the placeholder delivery wrote instead of
 * sending (the real site sends a real text message and has no such thing). The dev panel shows them like a phone
 * would. Returns an empty list on the real site without reading anything.
 */
export async function devInboxAction(): Promise<DevMessage[]> {
  if (!isDevLike) return [];
  const { data } = await createAdminSupabase()
    .from("dev_outbox")
    .select("id, channel, recipient, code, created_at")
    .order("created_at", { ascending: false })
    .limit(4);
  return (data ?? []).map((m) => ({
    id: String(m.id),
    channel: m.channel,
    to: m.recipient,
    code: m.code,
    at: Date.parse(m.created_at),
  }));
}
