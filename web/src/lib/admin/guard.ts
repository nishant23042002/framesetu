import "server-only";
import { needsFreshCode, type ActionResult } from "@/lib/admin/result";
import { staffForSensitive } from "@/lib/auth/fresh";
import { requireAnyRole, requireRole } from "@/lib/auth/guards";
import type { CurrentUser } from "@/lib/auth/user";
import type { Role } from "@/lib/otp/rules";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * The first lines of every team action: the right role (checked on the server, every time), and for decisions that
 * are hard to take back, a recent sign-in code. The database client acts as that person, so its rules apply and the
 * audit log names them.
 */
export async function staffAction(
  role: Role | readonly Role[],
  next: string,
  options: { sensitive?: boolean } = {},
): Promise<{ stop: ActionResult } | { stop?: undefined; user: CurrentUser; db: Awaited<ReturnType<typeof createServerSupabase>> }> {
  if (options.sensitive) {
    // Decisions that are hard to take back belong to one role: admin.
    const { user, fresh } = await staffForSensitive(typeof role === "string" ? role : "admin", next);
    if (!fresh) return { stop: needsFreshCode() };
    return { user, db: await createServerSupabase() };
  }
  const user = typeof role === "string" ? await requireRole(role, next) : await requireAnyRole(role, next);
  return { user, db: await createServerSupabase() };
}

/** A form value as trimmed text, cut to a sensible length. */
export const field = (data: FormData, name: string, max = 500): string => String(data.get(name) ?? "").trim().slice(0, max);
export const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
