import "server-only";
import type { PortalNavItem } from "@/components/portal/PortalNav";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** How much is waiting. Counts only: no personal data is read here. */
export type AdminCounts = { applications: number; changes: number; pages: number; photos: number; logos: number; reports: number };

export async function adminCounts(roles: readonly string[]): Promise<AdminCounts> {
  const isAdmin = roles.includes("admin");
  const moderates = isAdmin || roles.includes("moderator");
  const db = createAdminSupabase();
  const head = { count: "exact", head: true } as const;
  const [applications, changes, pages, photos, logos, reports] = await Promise.all([
    isAdmin ? db.from("creator_applications").select("id", head).eq("status", "submitted") : null,
    isAdmin ? db.from("creator_applications").select("id", head).eq("status", "changes_requested") : null,
    isAdmin ? db.from("creators").select("id", head).eq("status", "pending") : null,
    moderates ? db.from("portfolio_items").select("id", head).eq("moderation_status", "pending") : null,
    isAdmin ? db.from("creators").select("id", head).not("logo_path", "is", null).is("logo_reviewed_at", null).eq("is_demo", false) : null,
    moderates ? db.from("reports").select("id", head).in("status", ["open", "reviewing"]) : null,
  ]);
  return {
    applications: applications?.count ?? 0,
    changes: changes?.count ?? 0,
    pages: pages?.count ?? 0,
    photos: photos?.count ?? 0,
    logos: logos?.count ?? 0,
    reports: reports?.count ?? 0,
  };
}

/** The console's navigation for these roles. Hiding a link is only tidiness: every page checks again. */
export function adminNav(roles: readonly string[], counts: AdminCounts): PortalNavItem[] {
  const isAdmin = roles.includes("admin");
  const moderates = isAdmin || roles.includes("moderator");
  const items: (PortalNavItem & { show: boolean })[] = [
    { href: "/admin", label: "Overview", show: true },
    { href: "/admin/applications", label: "Applications", group: "Review", badge: counts.applications, show: isAdmin },
    { href: "/admin/pages", label: "Pages to approve", group: "Review", badge: counts.pages, show: isAdmin },
    { href: "/admin/photos", label: "Photos to check", group: "Review", badge: counts.photos + counts.logos, show: moderates },
    { href: "/admin/reports", label: "Reports", group: "Review", badge: counts.reports, show: moderates },
    { href: "/admin/creators", label: "Creators", group: "People", show: isAdmin },
    { href: "/admin/users", label: "Users and team", group: "People", show: isAdmin },
    { href: "/admin/subscriptions", label: "Subscriptions", group: "Platform", show: isAdmin },
    { href: "/admin/taxonomy", label: "Taxonomy and places", group: "Platform", show: isAdmin },
    { href: "/admin/settings", label: "Settings", group: "Platform", show: isAdmin },
    { href: "/admin/audit", label: "Audit log", group: "Platform", show: isAdmin },
    { href: "/admin/account", label: "My account", group: "You", show: true },
  ];
  return items.filter((i) => i.show).map(({ href, label, group, badge }) => ({ href, label, group, badge }));
}
