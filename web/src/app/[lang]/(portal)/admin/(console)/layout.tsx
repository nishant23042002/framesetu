import { Suspense } from "react";
import { PortalShell } from "@/components/portal/PortalShell";
import type { PortalNavItem } from "@/components/portal/PortalNav";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireStaff } from "@/lib/auth/guards";
import { createAdminSupabase } from "@/lib/supabase/admin";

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
  const isAdmin = user.roles.includes("admin");
  const canPhotos = isAdmin || user.roles.includes("moderator");

  // How much is waiting, for the numbers beside the links. Counts only: no personal data.
  const db = createAdminSupabase();
  const head = { count: "exact", head: true } as const;
  const [apps, pages, photos] = await Promise.all([
    isAdmin ? db.from("creator_applications").select("id", head).eq("status", "submitted") : null,
    isAdmin ? db.from("creators").select("id", head).eq("status", "pending") : null,
    canPhotos ? db.from("portfolio_items").select("id", head).eq("moderation_status", "pending") : null,
  ]);

  const nav: PortalNavItem[] = [{ href: localizedPath(locale, "/admin"), label: "Overview" }];
  if (isAdmin) nav.push({ href: localizedPath(locale, "/admin/applications"), label: "Applications", badge: apps?.count ?? 0 });
  if (isAdmin) nav.push({ href: localizedPath(locale, "/admin/pages"), label: "Pages to approve", badge: pages?.count ?? 0 });
  if (canPhotos) nav.push({ href: localizedPath(locale, "/admin/photos"), label: "Photos to check", badge: photos?.count ?? 0 });

  return (
    <PortalShell area="admin" title="Team console" user={user} nav={nav} loginPath="/admin/login">
      {children}
    </PortalShell>
  );
}
