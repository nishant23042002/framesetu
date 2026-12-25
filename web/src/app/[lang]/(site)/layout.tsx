import { Suspense } from "react";
import { SignInModal } from "@/components/auth/SignInModal";
import { buildSignInLabels } from "@/components/auth/sign-in-labels";
import { FloatingTools } from "@/components/layout/FloatingTools";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MotionInit } from "@/components/layout/MotionInit";
import { ShortlistTray } from "@/components/layout/ShortlistTray";
import { SkipLink } from "@/components/layout/SkipLink";
import { TabBar, tabCount } from "@/components/layout/TabBar";
import { features } from "@/config/flags";
import { DevToolsMount } from "@/components/dev/DevToolsMount";
import { NoticeCenter } from "@/components/notifications/NoticeCenter";
import { buildNoticeLabels } from "@/components/notifications/labels";
import { localizedPath } from "@/i18n/config";
import { getTranslator } from "@/i18n/messages";
import { getHomeData } from "@/lib/catalog";
import { availableChannels } from "@/lib/otp/channels";

/** The public website: header, footer, tab bar, shortlist and the sign-in window around every public page. */
export default async function SiteLayout({ children }: LayoutProps<"/[lang]">) {
  const { t, locale } = await getTranslator();
  // Which home sections have something to show: links to the others are left out of the menus.
  const { sections, suggestions, popular } = await getHomeData();

  return (
    <>
      <SkipLink label={t("a11y.skipToContent")} />
        <Header
          locale={locale}
          t={t}
          on={features}
          sections={sections}
          suggestions={suggestions}
          popular={popular}
        />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer
          locale={locale}
          t={t}
          on={features}
          sections={sections}
          reserveTabBar={tabCount(sections) >= 2}
        />
        {/* The tab bar reads the address, which a page with a variable part (like /admin/applications/[id]) only knows at request time. */}
        <Suspense fallback={null}>
          <TabBar locale={locale} t={t} on={features} sections={sections} />
        </Suspense>
        <FloatingTools
          toDark={t("theme.switchToDark")}
          toLight={t("theme.switchToLight")}
          shortlistLabel={t("header.shortlist")}
          toolsLabel={t("header.tools")}
          shortlistHref={
            features.shortlist && (!sections || sections.creators) ? localizedPath(locale, "/#creators") : null
          }
        />
        {features.shortlist ? (
          <ShortlistTray
            showActions={features.enquiries}
            copy={{
              tray: t("shortlist.tray"),
              count: t("shortlist.count", { n: "{n}" }),
              slotEmpty: t("shortlist.slotEmpty"),
              remove: t("shortlist.remove", { name: "{name}" }),
              clear: t("shortlist.clear"),
              compare: t("shortlist.compare"),
              enquire: t("shortlist.enquire"),
              added: t("shortlist.added", { name: "{name}" }),
              removed: t("shortlist.removed", { name: "{name}" }),
              full: t("shortlist.full"),
            }}
          />
        ) : null}
        {/* Sign in is a modal on every page. */}
        <SignInModal
          labels={buildSignInLabels(t)}
          lang={locale}
          channels={availableChannels()}
        />
        {/* The notification drawer, opened from the header menu or the phone menu. */}
        <NoticeCenter labels={buildNoticeLabels(t)} />
        <MotionInit />
        {/* Development only: plays the part of the phone that receives the sign-in code. Renders nothing on the real site. */}
        <DevToolsMount />
    </>
  );
}
