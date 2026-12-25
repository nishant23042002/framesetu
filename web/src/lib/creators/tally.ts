import type { SubscriptionState } from "@/lib/billing/state";
import type { PageStatus } from "./journey";

/**
 * The studio header's status light: one short answer to "can customers see my page right now?", and where to
 * go about it. Pure, so every combination is tested.
 */
export type Tally = {
  label: string;
  tone: "live" | "wait" | "idle" | "stop";
  /** Where the status leads, under /creator. */
  href: "/creator" | "/creator/subscription";
};

export function tally(status: PageStatus, subscription: SubscriptionState["state"], daysLeft: number | null = null, paused = false): Tally {
  if (status === "suspended") return { label: "Paused by the team", tone: "stop", href: "/creator" };
  if (status === "pending") return { label: "In review", tone: "wait", href: "/creator" };
  if (status === "rejected") return { label: "Changes needed", tone: "stop", href: "/creator" };
  if (status === "draft") return { label: "Draft", tone: "idle", href: "/creator" };
  if (subscription === "lapsed") return { label: "Hidden, plan ended", tone: "stop", href: "/creator/subscription" };
  if (subscription === "none") return { label: "Approved, not live yet", tone: "wait", href: "/creator/subscription" };
  if (paused) return { label: "Hidden by you", tone: "idle", href: "/creator" };
  if (subscription === "ending" && daysLeft !== null)
    return { label: `Live, ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`, tone: "wait", href: "/creator/subscription" };
  return { label: "Live", tone: "live", href: "/creator" };
}
