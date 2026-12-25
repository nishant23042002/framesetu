import type { Workspace } from "./workspace";

/**
 * What still stands between a creator and sending their page to the team, in the words shown to them. The database
 * checks the same things; this only says them out loud.
 */
export function readiness(w: Workspace, smsOff: boolean) {
  const p = w.profile;
  const profileDone = Boolean(p && p.business.trim().length > 1 && p.crafts.length > 0 && w.services.length > 0 && p.areas.length > 0);
  const photosDone = w.items.total >= w.minItems;
  const steps: { key: "phone" | "email" | "profile" | "photos"; label: string; done: boolean }[] = [
    {
      key: "phone",
      label: w.phoneVerified
        ? "Your mobile number is verified"
        : w.phoneConfirmed
          ? "Your mobile number is confirmed by the team"
          : // While no text-message provider is switched on, nobody can prove a number with a code.
            smsOff
            ? "The team confirms your mobile number by calling you"
            : "Your mobile number is verified",
      done: w.phoneVerified || w.phoneConfirmed,
    },
    { key: "email", label: "Your email address is verified", done: w.emailVerified },
    { key: "profile", label: "Your profile is filled in", done: profileDone },
    { key: "photos", label: `At least ${w.minItems} photos added (you have ${w.items.total})`, done: photosDone },
  ];
  const blockers = steps.filter((s) => !s.done).map((s) => s.label);
  return { steps, blockers, ready: blockers.length === 0, profileDone, photosDone };
}
