"use client";

import { useAudience } from "@/lib/auth/use-session";

/**
 * Shows an invitation to join as a creator only to people it is meant for: visitors, customers and applicants.
 * A creator already is one, and a team account cannot apply, so for them it is simply not drawn (the header and the
 * phone tab take them to their own studio instead). Used around every "Join as a Creator" call to action that sits in
 * a page shared by everyone: the home band, the footer and the phone menu.
 */
export function JoinGate({ children }: { children: React.ReactNode }) {
  const audience = useAudience();
  return audience === "creator" || audience === "team" ? null : <>{children}</>;
}

/** The opposite: only for signed-in creators and the team (their way back into their own area). */
export function OwnAreaOnly({ children }: { children: React.ReactNode }) {
  const audience = useAudience();
  return audience === "creator" || audience === "team" ? <>{children}</> : null;
}

/** Only for people who are not signed in at all. */
export function VisitorOnly({ children }: { children: React.ReactNode }) {
  return useAudience() === "visitor" ? <>{children}</> : null;
}
