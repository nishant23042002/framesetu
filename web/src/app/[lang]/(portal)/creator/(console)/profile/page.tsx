import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProfileEditor } from "@/components/creator/ProfileEditor";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { loadWorkspace } from "@/lib/creators/workspace";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <Body />
    </Suspense>
  );
}

async function Body() {
  const locale = await getLocale();
  const user = await requireRole("creator", localizedPath(locale, "/creator/profile"), locale);
  const w = await loadWorkspace(user.id);
  if (!w.creator || !w.profile) {
    return (
      <section className="cs-panel">
        <h2>Your profile</h2>
        <p className="cs-lead">There is no creator page for you yet.</p>
        <Link href={localizedPath(locale, "/join")} className="cs-go cs-join-cta">Go to your application</Link>
      </section>
    );
  }
  return (
    <>
      <ProfileEditor initial={{ profile: w.profile, services: w.services, styles: w.styles }} year={new Date().getFullYear()} />
    </>
  );
}
