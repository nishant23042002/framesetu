import type { SubscriptionState } from "@/lib/billing/state";

/**
 * Where a creator is on the way to being on the website, and the one thing to do next. The overview shows this as
 * a tracker, so a creator never has to guess. Pure, so every combination is tested.
 *
 *   Build your page  ->  Team approval  ->  Subscribe  ->  Live
 *
 * Registration and the application are free and already behind them (a creator page exists only once the team
 * approved the application).
 */
export type PageStatus = "draft" | "pending" | "approved" | "rejected" | "suspended";
export type StepKey = "build" | "approval" | "subscribe" | "live";
export type StepState = "done" | "current" | "todo";

export type JourneyInput = {
  status: PageStatus;
  /** Profile filled in, enough photos, email verified: everything the database asks before a page can be sent. */
  readyToSend: boolean;
  subscription: SubscriptionState["state"];
};

export type Journey = {
  steps: { key: StepKey; label: string; state: StepState }[];
  headline: string;
  text: string;
  cta: { label: string; href: string } | null;
  live: boolean;
};

const LABELS: Record<StepKey, string> = {
  build: "Build your page",
  approval: "Team approval",
  subscribe: "Subscribe",
  live: "Live on FrameSetu",
};

export function journey({ status, readyToSend, subscription }: JourneyInput): Journey {
  const paid = subscription === "active" || subscription === "ending";
  const approved = status === "approved";
  const live = approved && paid;

  let current: StepKey;
  if (live) current = "live";
  else if (approved) current = "subscribe";
  else if (status === "pending") current = "approval";
  else current = "build";

  const order: StepKey[] = ["build", "approval", "subscribe", "live"];
  const at = order.indexOf(current);
  const steps = order.map((key, i) => ({
    key,
    label: LABELS[key],
    state: (live || i < at ? "done" : i === at ? "current" : "todo") as StepState,
  }));

  if (status === "suspended") {
    return {
      steps: steps.map((s) => ({ ...s, state: s.state === "done" ? "done" : "todo" })),
      headline: "Your page is paused",
      text: "Please contact the FrameSetu team to find out why and what to do next.",
      cta: null,
      live: false,
    };
  }
  if (live) {
    return {
      steps,
      headline: "You are live",
      text: "Customers can find you and send you enquiries.",
      cta: { label: "View my page", href: "view" },
      live,
    };
  }
  if (approved) {
    return {
      steps,
      headline: subscription === "lapsed" ? "Your subscription has ended" : "Approved. One step to go live",
      text:
        subscription === "lapsed"
          ? "Your page is hidden until you renew. Your photos and profile are safe."
          : "The team approved your page. Start your subscription and it appears on the website straight away.",
      cta: { label: subscription === "lapsed" ? "Renew subscription" : "Start subscription", href: "/creator/subscription" },
      live: false,
    };
  }
  if (status === "pending") {
    return {
      steps,
      headline: "Your page is with the team",
      text: "We are checking it. You can keep adding photos while you wait. We will tell you when it is decided.",
      cta: { label: "Add more photos", href: "/creator/photos" },
      live: false,
    };
  }
  return {
    steps,
    headline: status === "rejected" ? "The team asked for changes" : "Build your page",
    text:
      status === "rejected"
        ? "Read the note, update your page, and send it again."
        : "Fill in your profile and add your best work. Registration is free: you pay only after the team approves your page.",
    cta: readyToSend
      ? { label: "Send my page to the team", href: "/creator#send" }
      : { label: "Continue building", href: "/creator/profile" },
    live: false,
  };
}
