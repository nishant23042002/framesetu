import "server-only";
import { redirect } from "next/navigation";
import { localizedPath, type Locale } from "@/i18n/config";
import { isFreshSignIn, type Role } from "@/lib/otp/rules";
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
  return `${localizedPath(locale, "/sign-in")}?${query}`;
}

export async function requireUser(next: string, locale: Locale = "en"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(signInUrl(locale, next));
  return user;
}

export async function requireRole(role: Role, next: string, locale: Locale = "en"): Promise<CurrentUser> {
  const user = await requireUser(next, locale);
  if (!user.roles.includes(role)) redirect(localizedPath(locale, "/"));
  return user;
}

export async function requireFresh(role: Role, next: string, locale: Locale = "en"): Promise<CurrentUser> {
  const user = await requireRole(role, next, locale);
  if (!isFreshSignIn(user.lastSignInAt, Date.now())) redirect(signInUrl(locale, next, true));
  return user;
}
