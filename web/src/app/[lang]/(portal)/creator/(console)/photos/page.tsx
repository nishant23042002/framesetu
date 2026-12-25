import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Portfolio, type Item } from "@/components/creator/portfolio/Portfolio";
import { env } from "@/config/env";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { canonicalVideoUrl, type VideoProvider } from "@/lib/creators/video-link";
import { loadWorkspace } from "@/lib/creators/workspace";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/styles/studio-mypage.css";
import "@/styles/studio-portfolio.css";

export const metadata: Metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <Suspense fallback={null}>
      <Body />
    </Suspense>
  );
}

async function Body() {
  const locale = await getLocale();
  const user = await requireRole("creator", localizedPath(locale, "/creator/photos"), locale);
  const w = await loadWorkspace(user.id);
  if (!w.creator) {
    return (
      <section className="sx-card sf-none">
        <p>
          <b>There is no creator page for you yet</b>
          Start with your application.
        </p>
        <Link href={localizedPath(locale, "/join")} className="sx-btn sx-primary">
          Go to your application
        </Link>
      </section>
    );
  }
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("portfolio_items")
    .select("id, kind, moderation_status, alt_text, variants, reject_reason, video_provider, video_id, sort")
    .eq("creator_id", w.creator.id)
    .order("sort", { ascending: true });
  const base = `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio-public/`;
  const items: Item[] = (data ?? []).map((i) => {
    const v = (i.variants ?? {}) as Record<string, string>;
    const picture = v.thumb ?? v.medium;
    const provider = i.video_provider as VideoProvider | null;
    return {
      id: i.id,
      video: i.kind === "video" && provider && i.video_id ? { provider, url: canonicalVideoUrl(provider, i.video_id) } : null,
      status: i.moderation_status,
      title: i.alt_text ?? "",
      picture: picture ? base + picture : null,
      reason: i.reject_reason,
    };
  });
  return <Portfolio items={items} coverId={w.creator.coverId} min={w.minItems} />;
}
