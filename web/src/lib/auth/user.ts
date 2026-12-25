import "server-only";
import { connection } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSessionExpired, isStaff, type Role } from "@/lib/otp/rules";

export type CurrentUser = {
  id: string;
  /** E.164, or null for someone who signed in by email only. */
  phone: string | null;
  phoneVerified: boolean;
  email: string | null;
  emailVerified: boolean;
  /** A number typed while signing in by email: a way to reach them, not proof of anything. */
  contactPhone: string | null;
  locale: string;
  /** When the account was made (ISO). */
  createdAt: string;
  fullName: string | null;
  roles: Role[];
  isStaff: boolean;
  isDemo: boolean;
  /** When this person last entered a sign-in code, in milliseconds. */
  lastSignInAt: number;
};

/**
 * Who is signed in, or null. Asks Supabase Auth to check the session (it does not trust the cookie
 * on its own), reads the person's roles and profile through the database security rules, and ends the
 * session when its time is up (12 hours for staff).
 * Pages that call this must sit inside <Suspense>: it reads the request's cookies.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Reading a session is request-time work (it uses the clock and the network): say so first.
  await connection();
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: roleRows }, { data: profile }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase
      .from("profiles")
      .select("phone_e164, phone_verified_at, email, email_verified_at, contact_phone_e164, locale, full_name, is_demo")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const roles = (roleRows ?? []).map((r) => r.role as Role);
  const lastSignInAt = Date.parse(user.last_sign_in_at ?? user.created_at);
  if (isSessionExpired(lastSignInAt, Date.now(), roles)) return null;

  return {
    id: user.id,
    phone: profile?.phone_e164 ?? null,
    phoneVerified: Boolean(profile?.phone_verified_at),
    email: profile?.email ?? null,
    emailVerified: Boolean(profile?.email_verified_at),
    contactPhone: profile?.contact_phone_e164 ?? null,
    locale: profile?.locale ?? "en",
    createdAt: user.created_at,
    fullName: profile?.full_name ?? null,
    roles,
    isStaff: isStaff(roles),
    isDemo: Boolean(profile?.is_demo),
    lastSignInAt,
  };
}
