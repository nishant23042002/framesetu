import { Suspense } from "react";
import { ConsoleProvider, FreshBadge } from "@/components/admin/ConsoleProvider";
import { PortalShell } from "@/components/portal/PortalShell";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { adminCounts, adminNav } from "@/lib/admin/overview";
import { requireStaff } from "@/lib/auth/guards";
import { SESSION_RULES } from "@/lib/otp/rules";
import "@/styles/admin.css";

/**
 * The team console. Every page inside is behind this check: not signed in goes to the team's own sign-in page;
 * signed in without a team role gets a plain 404, as if the console did not exist. Each page and each action
 * checks its own role again, because hiding a link is not protection.
 */
export default function ConsoleLayout({ children }: LayoutProps<"/[lang]/admin">) {
  return (
    <Suspense fallback={<div className="pt-wait" aria-busy="true" />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const user = await requireStaff("/admin", locale);
  const counts = await adminCounts(user.roles);
  const nav = adminNav(user.roles, counts).map((item) => ({ ...item, href: localizedPath(locale, item.href) }));

  return (
    <ConsoleProvider signedInAt={user.lastSignInAt} windowMinutes={SESSION_RULES.freshOtpMinutes}>
      <PortalShell
        area="admin"
        title="Team console"
        user={user}
        nav={nav}
        loginPath="/admin/login"
        status={<FreshBadge />}
        accountHref={localizedPath(locale, "/admin/account")}
      >
        {children}
      </PortalShell>
    </ConsoleProvider>
  );
}
