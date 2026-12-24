import { isStaff } from "@/lib/otp/rules";

/**
 * Where each kind of person lands, and which door they may use. Pure, so the browser, the server actions and the
 * tests all follow the same rules.
 *
 * There are only two doors:
 *
 *   public   the sign-in window on the website. Everyone who is not on the team: customers, applicants and creators.
 *            Nobody chooses "I am a creator" here. A person is a customer first; they become a creator only when the
 *            team approves their application, and then the same account simply gains a creator area. Team members
 *            are refused here and sent to their own door.
 *   staff    /admin/login. Only the team (admin, moderator, verifier). Anyone else is refused.
 */
export type Portal = "public" | "staff";
export const PORTALS: readonly Portal[] = ["public", "staff"];

export const readPortal = (value: unknown): Portal => (value === "staff" ? "staff" : "public");

/** True for a path inside an area, "/admin" and "/admin/x" but not "/administrator". */
const inside = (path: string, area: string) => path === area || path.startsWith(`${area}/`);

export function roleHome(roles: readonly string[]): "/admin" | "/creator" | "/" {
  if (isStaff(roles)) return "/admin";
  if (roles.includes("creator")) return "/creator";
  return "/";
}

/**
 * The page to open right after signing in.
 *   - The team always lands in the console (unless the page they asked for is inside it).
 *   - Everyone else goes back to the page they were on, so signing in never throws a creator out of what they were
 *     reading. Their own area is one tap away in the account menu.
 *   - Asking for the team's area never leads there for anyone else, and asking for the creator area without being a
 *     creator leads to the application, which is the only way to become one.
 */
export function destinationAfterSignIn(roles: readonly string[], requested: string): string {
  const path = requested.split(/[?#]/)[0] ?? "/";
  const isLogin = path === "/admin/login";
  if (isStaff(roles)) return inside(path, "/admin") && !isLogin ? requested : "/admin";
  if (isLogin || inside(path, "/admin")) return "/";
  if (inside(path, "/creator") && !roles.includes("creator")) return "/join";
  return requested;
}

/** Which sign-in an area uses when someone is not signed in: the team's own page, or the website's window. */
export function loginPathFor(next: string): "/admin/login" | "/sign-in" {
  const path = next.split(/[?#]/)[0] ?? "";
  return inside(path, "/admin") ? "/admin/login" : "/sign-in";
}

/** What the person is, for the menus: one word, never a choice made at the door. */
export type CreatorStatus = "none" | "submitted" | "changes_requested" | "declined" | "creator";

/** The account menu's creator entry: becomes a creator only through an approved application. */
export function creatorStatus(roles: readonly string[], application: string | null): CreatorStatus {
  if (roles.includes("creator")) return "creator";
  if (application === "submitted" || application === "changes_requested" || application === "declined") return application;
  return "none";
}
