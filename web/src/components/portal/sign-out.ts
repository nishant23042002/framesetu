"use server";

import { redirect } from "next/navigation";
import { endSession } from "@/lib/auth/session";

const LOGINS = new Set(["/admin/login", "/"]);

/** Ends the session on the server (the cookies are cleared, the token is revoked) and goes to the team's sign-in page (or the website, for a creator). */
export async function signOutPortalAction(formData: FormData): Promise<void> {
  await endSession();
  const to = String(formData.get("to") ?? "/");
  redirect(LOGINS.has(to) ? to : "/");
}
