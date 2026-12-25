import { Suspense } from "react";
import type { StudioSection } from "@/components/studio-shell/sections";
import { StudioShell, type StudioPage } from "@/components/studio-shell/StudioShell";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { loadBilling } from "@/lib/billing/load";
import { tally } from "@/lib/creators/tally";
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
  const b = w.creator ? await loadBilling(w.creator.id) : null;
  // A number on Plan when it needs attention: approved but not started, running out, or ended.
  const needsPay = Boolean(w.creator && b && ((w.creator.status === "approved" && b.state === "none") || b.state === "ending" || b.state === "lapsed"));
  const at = (path: string) => localizedPath(locale, path);

  const c = w.creator;
  const paid = b?.state === "active" || b?.state === "ending";
  const open = Boolean(c && c.status === "approved" && paid && !c.paused);

  const sections: StudioSection[] = [
    { href: at("/creator"), label: "Home", icon: "home" },
    { href: at("/creator/my-page"), label: "My page", icon: "page", also: [at("/creator/profile"), at("/creator/packages")] },
    // A number here means the team sent photos back.
    { href: at("/creator/photos"), label: "Portfolio", icon: "photos", badge: w.items.rejected || undefined },
    { href: at("/creator/enquiries"), label: "Enquiries", icon: "enquiries" },
    { href: at("/creator/subscription"), label: "Plan", icon: "plan", badge: needsPay ? 1 : undefined },
  ];

  const page: StudioPage | null =
    c && b ? { name: w.profile?.business || user.fullName || "Your studio", logoUrl: c.logoUrl, tally: tally(c.status, b.state, b.daysLeft, c.paused) } : null;

  return (
    <StudioShell user={user} page={page} sections={sections} viewPath={open && c ? at(`/creators/${w.areaSlug ?? "raigad"}/${c.slug}`) : null}>
      {children}
    </StudioShell>
  );
}
