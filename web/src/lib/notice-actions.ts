"use server";

import { getCurrentUser } from "@/lib/auth/user";
import { listNotices, markRead, type Notice } from "@/lib/notifications";
import { createServerSupabase } from "@/lib/supabase/server";

/** The signed-in person's own notifications, newest first. null when nobody is signed in. */
export async function loadNoticesAction(): Promise<Notice[] | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const db = await createServerSupabase();
  // "Your plan ends soon" has no clock job behind it yet: it is written when the creator looks.
  if (user.roles.includes("creator")) await db.rpc("ensure_subscription_notice");
  return listNotices(db, user.id);
}

export async function markNoticeReadAction(id: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || !/^[0-9a-f-]{36}$/i.test(id)) return false;
  return markRead(await createServerSupabase(), user.id, id);
}

export async function markAllNoticesReadAction(): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  return markRead(await createServerSupabase(), user.id);
}
