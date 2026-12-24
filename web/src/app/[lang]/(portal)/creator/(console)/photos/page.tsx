import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PhotoManager, type PhotoItem } from "@/components/creator/PhotoManager";
import { env } from "@/config/env";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { loadWorkspace } from "@/lib/creators/workspace";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Photos" };

export default function PhotosPage() {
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
      <section className="cs-panel">
        <h2>Your photos</h2>
        <p className="cs-lead">There is no creator page for you yet.</p>
        <Link href={localizedPath(locale, "/join")} className="cs-go cs-join-cta">Go to your application</Link>
      </section>
    );
  }
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("portfolio_items")
    .select("id, moderation_status, alt_text, variants, reject_reason, sort")
    .eq("creator_id", w.creator.id)
    .neq("kind", "video")
    .order("sort", { ascending: true });
  const base = `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio-public/`;
  const items: PhotoItem[] = (data ?? []).map((i) => {
    const thumb = (i.variants as Record<string, string> | null)?.thumb;
    return { id: i.id, status: i.moderation_status, alt: i.alt_text ?? "", thumb: thumb ? base + thumb : null, reason: i.reject_reason };
  });
  return (
    <>
      <PhotoManager items={items} min={w.minItems} />
    </>
  );
}
