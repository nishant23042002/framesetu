import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogoUpload } from "@/components/creator/LogoUpload";
import { BackToMyPage } from "@/components/creator/my-page/BackToMyPage";
import { ProfileEditor } from "@/components/creator/ProfileEditor";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { loadWorkspace } from "@/lib/creators/workspace";
import "@/styles/creator-home.css";
import "@/styles/studio-mypage.css";
import "@/styles/studio-profile.css";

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
      <BackToMyPage href={localizedPath(locale, "/creator/my-page")} />
      <ProfileEditor
        initial={{ profile: w.profile, services: w.services, styles: w.styles }}
        year={new Date().getFullYear()}
        logo={
          <div className="ch">
            <LogoUpload url={w.creator.logoUrl} name={w.profile.business} />
            {w.logoWaiting ? (
              <p className="ch-fine" role="status">
                Waiting for review: your logo shows on your page after the team has looked at it.
              </p>
            ) : null}
          </div>
        }
      />
    </>
  );
}
