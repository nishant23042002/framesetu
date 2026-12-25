import "server-only";
import { isFreshSignIn, type Role } from "@/lib/otp/rules";
import { requireRole } from "./guards";
import type { CurrentUser } from "./user";

/**
 * The check for a sensitive team action. Unlike requireFresh it never redirects: the answer says whether the code is
 * recent enough, so the action can ask for a new one without throwing away what the person typed.
 */
export async function staffForSensitive(role: Role, next: string): Promise<{ user: CurrentUser; fresh: boolean }> {
  const user = await requireRole(role, next);
  return { user, fresh: isFreshSignIn(user.lastSignInAt, Date.now()) };
}
