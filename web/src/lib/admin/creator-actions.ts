"use server";

import { field, isUuid, staffAction } from "@/lib/admin/guard";
import { done, refused, type ActionResult } from "@/lib/admin/result";
import { publicSiteChanged } from "@/lib/creators/revalidate";

/**
 * A creator's page going on the website, coming off it, or going back to them. The database allows only these moves
 * (pending to approved or sent back, approved to suspended and back), writes the log line and tells the creator.
 */
const MOVES = {
  approve: { from: "pending", to: "approved", needsNote: false, word: "approved" },
  reject: { from: "pending", to: "rejected", needsNote: true, word: "sent back" },
  suspend: { from: "approved", to: "suspended", needsNote: true, word: "suspended" },
  reinstate: { from: "suspended", to: "approved", needsNote: false, word: "reinstated" },
} as const;

export async function creatorStatusAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  const move = MOVES[field(data, "decision", 20) as keyof typeof MOVES];
  const note = field(data, "note", 500);
  if (!isUuid(id) || !move) return refused("That did not work. Reload the page and try again.");
  if (move.needsNote && note.length < 3) return refused("Write the reason. The creator reads it.");

  const who = await staffAction("admin", `/admin/creators/${id}`, { sensitive: true });
  if (who.stop) return who.stop;

  const { data: changed, error } = await who.db
    .from("creators")
    .update({ status: move.to, status_reason: move.needsNote ? note : null })
    .eq("id", id)
    .eq("status", move.from)
    .select("id");
  if (error || !changed?.length) return refused("That did not work. Check the page is still in the same state and try again.");
  publicSiteChanged();
  return done(`Done: ${move.word}.`);
}
