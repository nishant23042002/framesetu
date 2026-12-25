import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { noticeHref, noticeText, type NoticeTemplate } from "@/lib/notice-copy";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { Database, Json } from "@/lib/supabase/database.types";

/**
 * In-app notifications (public.notifications).
 *
 * Status changes (applications, pages, photos, plans) write their own rows inside the database, so no code path
 * can forget them. The server writes the few that are not a status change (a logo decision) with `notifyUser`.
 * Reading and marking read go through the person's own session, and always filter by their own id: an admin is
 * allowed by the database to read every row, but their bell must show only theirs.
 */
export type Notice = { id: string; title: string; body: string; href: string; unread: boolean; at: string };

type Db = SupabaseClient<Database>;

export async function unreadCount(db: Db, userId: string): Promise<number> {
  const { count } = await db
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("channel", "in_app")
    .neq("status", "read");
  return count ?? 0;
}

export async function listNotices(db: Db, userId: string, limit = 30): Promise<Notice[]> {
  const { data } = await db
    .from("notifications")
    .select("id, template, payload, status, created_at")
    .eq("user_id", userId)
    .eq("channel", "in_app")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((row) => {
    const payload = (row.payload && typeof row.payload === "object" && !Array.isArray(row.payload) ? row.payload : {}) as Record<string, unknown>;
    return {
      id: row.id,
      ...noticeText(row.template, payload),
      href: noticeHref(row.template, payload),
      unread: row.status !== "read",
      at: row.created_at,
    };
  });
}

/** One row, or all of a person's unread rows when no id is given. */
export async function markRead(db: Db, userId: string, id?: string): Promise<boolean> {
  let query = db.from("notifications").update({ status: "read" }).eq("user_id", userId).neq("status", "read");
  if (id) query = query.eq("id", id);
  const { error } = await query;
  return !error;
}

/** Writes one notification with the server's key. A failure is not worth failing the action it reports on. */
export async function notifyUser(userId: string, template: NoticeTemplate, payload: Record<string, unknown> = {}): Promise<void> {
  const { error } = await createAdminSupabase().rpc("notify_user", { p_user: userId, p_template: template, p_payload: payload as Json });
  if (error) console.error(`notification ${template} was not written: ${error.message}`);
}
