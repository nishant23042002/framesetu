import "server-only";
import { notFound, redirect } from "next/navigation";
import { localizedPath, type Locale } from "@/i18n/config";
import { isFreshSignIn, isStaff, STAFF_ROLES, type Role } from "@/lib/otp/rules";
import { loginPathFor } from "./role-home";
import { getCurrentUser, type CurrentUser } from "./user";

/**
 * Checks for pages and actions that need a signed-in person. Call them in the page or action itself,
 * close to the data (hiding a button is not protection).
 *
 *   requireUser     signed in at all, or go to the sign-in page and come back
 *   requireRole     signed in with this role
 *   requireFresh    for sensitive staff actions (a verification decision, deleting data, changing
 *                   settings): a code must have been entered in the last 5 minutes, else the sign-in
 *                   page asks for a new one. M1b provides the check; the admin pages that use it are
 *                   built in M5a.
 */
function signInUrl(locale: Locale, next: string, reauth = false): string {
  const query = new URLSearchParams({ next });
  if (reauth) query.set("reauth", "1");
  // Each area has its own sign-in page: /admin and /creator use theirs, everything else the website's window.
  return `${localizedPath(locale, loginPathFor(next))}?${query}`;
}

export async function requireUser(next: string, locale: Locale = "en"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(signInUrl(locale, next));
  return user;
}

export async function requireRole(role: Role, next: string, locale: Locale = "en"): Promise<CurrentUser> {
  const user = await requireUser(next, locale);
  if (!user.roles.includes(role)) {
    // The team's console does not admit it exists to anyone else: a plain 404. A signed-in person who is not a
    // creator is pointed to the application. Anything else goes home.
    if ((STAFF_ROLES as readonly string[]).includes(role)) notFound();
    redirect(localizedPath(locale, role === "creator" ? "/join" : "/"));
  }
  return user;
}

/** Any team member (admin, moderator or verifier), or a plain 404. Use for the console as a whole. */
export async function requireStaff(next: string, locale: Locale = "en"): Promise<CurrentUser> {
  const user = await requireUser(next, locale);
  if (!isStaff(user.roles)) notFound();
  return user;
}

/** A signed-in team member who holds at least one of these roles, or a plain 404. */
export async function requireAnyRole(roles: readonly Role[], next: string, locale: Locale = "en"): Promise<CurrentUser> {
  const user = await requireUser(next, locale);
  if (!roles.some((r) => user.roles.includes(r))) notFound();
  return user;
}

export async function requireFresh(role: Role, next: string, locale: Locale = "en"): Promise<CurrentUser> {
  const user = await requireRole(role, next, locale);
  if (!isFreshSignIn(user.lastSignInAt, Date.now())) redirect(signInUrl(locale, next, true));
  return user;
}
