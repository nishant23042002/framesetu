"use server";

import { field, isUuid, staffAction } from "@/lib/admin/guard";
import { done, refused, type ActionResult } from "@/lib/admin/result";

const STATUS = { review: "reviewing", dismiss: "dismissed", actioned: "actioned", reopen: "open" } as const;

/** Moves a report along. What is done about the page or photo happens on those screens. The database logs it. */
export async function reportAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  const status = STATUS[field(data, "decision", 20) as keyof typeof STATUS];
  if (!isUuid(id) || !status) return refused("That report was not found.");
  const who = await staffAction(["admin", "moderator"], "/admin/reports");
  if (who.stop) return who.stop;
  const { data: changed, error } = await who.db.from("reports").update({ status, handled_by: who.user.id }).eq("id", id).select("id");
  return error || !changed?.length ? refused("That could not be saved.") : done(status === "reviewing" ? "Marked as being looked at." : "Saved.");
}
