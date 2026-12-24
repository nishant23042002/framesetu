"use client";

import { useSyncExternalStore } from "react";
import { currentUserAction } from "@/app/[lang]/(site)/sign-in/actions";
import type { SignedInInfo } from "@/app/[lang]/(site)/sign-in/state";

/**
 * Who is signed in, for every part of a public page that depends on it (the header button, the phone menu, the
 * phone tab, the footer and home "Join" calls to action). The pages themselves are the same for everyone so they can
 * be cached; this is asked once per page load, shared by all of them, and asked again after a sign-in or sign-out
 * (the event "framesetu:session"). Until it answers, everybody is treated as a visitor.
 */
type Snapshot = { ready: boolean; user: SignedInInfo | null };

const WAITING: Snapshot = { ready: false, user: null };
let state: Snapshot = WAITING;
let busy = false;
const listeners = new Set<() => void>();

function load() {
  if (busy) return;
  busy = true;
  currentUserAction()
    .then((user) => {
      state = { ready: true, user };
      listeners.forEach((l) => l());
    })
    .catch(() => undefined)
    .finally(() => {
      busy = false;
    });
}

if (typeof window !== "undefined") window.addEventListener("framesetu:session", load);

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!state.ready) load();
  return () => listeners.delete(listener);
}

export function useSession(): Snapshot {
  return useSyncExternalStore(subscribe, () => state, () => WAITING);
}

/** What kind of visitor this is, for deciding which call to action to show. */
export type Audience = "visitor" | "member" | "creator" | "team";

export function audienceOf(user: SignedInInfo | null): Audience {
  if (!user) return "visitor";
  if (user.home === "/admin") return "team";
  if (user.creator === "creator") return "creator";
  return "member";
}

export function useAudience(): Audience {
  return audienceOf(useSession().user);
}
