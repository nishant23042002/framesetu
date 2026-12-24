import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PortalLogin } from "@/components/portal/PortalLogin";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { destinationAfterSignIn } from "@/lib/auth/role-home";
import { safeNextPath } from "@/lib/auth/next-path";
import { getCurrentUser } from "@/lib/auth/user";
import { isStaff } from "@/lib/otp/rules";

export const metadata: Metadata = { title: "Team sign-in" };

/** The team's own door. Not linked from the website. */
export default function StaffLoginPage({ searchParams }: PageProps<"/[lang]/admin/login">) {
  return (
    <Suspense fallback={null}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/[lang]/admin/login">["searchParams"] }) {
  const q = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const reauth = first(q.reauth) === "1";
  const next = safeNextPath(first(q.next), "/admin");
  const locale = await getLocale();

  const user = await getCurrentUser();
  // Already on the team and no fresh code was asked for: straight to the console.
  if (user && isStaff(user.roles) && !reauth) redirect(localizedPath(locale, destinationAfterSignIn(user.roles, next)));

  return (
    <PortalLogin
      next={next}
      reauth={reauth}
      title="Team sign-in"
      lead="For the FRAMESETU team. Customers and creators sign in on the website."
    />
  );
}
