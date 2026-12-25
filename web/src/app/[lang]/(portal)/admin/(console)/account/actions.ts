"use server";

import { field } from "@/lib/admin/guard";
import { done, refused, type ActionResult } from "@/lib/admin/result";
import { cleanName } from "@/lib/auth/person";
import { requireStaff } from "@/lib/auth/guards";
import { createServerSupabase } from "@/lib/supabase/server";

/** A team member's own display name. Any team role; only their own row. */
export async function saveOwnNameAction(data: FormData): Promise<ActionResult> {
  const user = await requireStaff("/admin/account");
  const name = cleanName(field(data, "full_name", 120));
  if (!name) return refused("Write a name with at least two letters.");
  const db = await createServerSupabase();
  const { error } = await db.from("profiles").update({ full_name: name }).eq("id", user.id);
  return error ? refused("The name could not be saved.") : done("Name saved.");
}
