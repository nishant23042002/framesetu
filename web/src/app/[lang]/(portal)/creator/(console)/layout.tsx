import { Suspense } from "react";
import { PortalShell } from "@/components/portal/PortalShell";
import type { PortalNavItem } from "@/components/portal/PortalNav";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { loadWorkspace } from "@/lib/creators/workspace";

/**
 * The creator area. A creator is simply an account whose application the team approved, so there is no creator
 * sign-in of its own: not signed in goes to the website's sign-in (and comes back here), and signed in without a
 * creator role goes to the application.
 */
export default function CreatorConsoleLayout({ children }: LayoutProps<"/[lang]/creator">) {
  return (
    <Suspense fallback={<div className="pt-wait" aria-busy="true" />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const user = await requireRole("creator", "/creator", locale);
  const w = await loadWorkspace(user.id);
  const nav: PortalNavItem[] = [
    { href: localizedPath(locale, "/creator"), label: "Overview" },
    { href: localizedPath(locale, "/creator/profile"), label: "Profile" },
    { href: localizedPath(locale, "/creator/photos"), label: "Photos" },
  ];
  if (w.creator?.status === "approved") {
    nav.push({ href: localizedPath(locale, `/creators/${w.areaSlug ?? "raigad"}/${w.creator.slug}`), label: "View my page" });
  }
  return (
    <PortalShell area="creator" title="Creator Studio" user={user} nav={nav} loginPath="/">
      {children}
    </PortalShell>
  );
}
