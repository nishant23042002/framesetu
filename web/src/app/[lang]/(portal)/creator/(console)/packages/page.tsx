import type { Metadata } from "next";
import { Suspense } from "react";
import { BackToMyPage } from "@/components/creator/my-page/BackToMyPage";
import { PackagesEditor, type PackageDraft } from "@/components/creator/PackagesEditor";
import { localizedPath } from "@/i18n/config";
import { getLocale } from "@/i18n/messages";
import { requireRole } from "@/lib/auth/guards";
import { createServerSupabase } from "@/lib/supabase/server";
import "@/styles/studio-mypage.css";
import "@/styles/studio-portfolio.css";

export const metadata: Metadata = { title: "Packages and prices" };

export default function PackagesPage() {
  return (
    <Suspense fallback={null}>
      <Body />
    </Suspense>
  );
}

async function Body() {
  const locale = await getLocale();
  const user = await requireRole("creator", "/creator/packages", locale);
  const supabase = await createServerSupabase();
  const { data: creator } = await supabase.from("creators").select("id").eq("user_id", user.id).maybeSingle();
  const { data } = creator
    ? await supabase.from("packages").select("*").eq("creator_id", creator.id).order("sort")
    : { data: [] };
  const initial: PackageDraft[] = (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description ?? "",
    price: p.price_minor === null ? "" : String(Math.round(Number(p.price_minor) / 100)),
    hours: p.duration_minutes === null ? "" : String(Math.round(p.duration_minutes / 60)),
    travel: p.travel_fee_minor === null ? "" : String(Math.round(Number(p.travel_fee_minor) / 100)),
    inclusions: Array.isArray(p.inclusions) ? (p.inclusions as string[]).join("\n") : "",
    active: p.active,
  }));
  return (
    <div className="sk-page">
      <div>
        <BackToMyPage href={localizedPath(locale, "/creator/my-page")} />
        <header className="sx-head">
          <div>
            <h1>Packages and prices</h1>
            <p>What you offer and what it costs. A saved change shows on your page straight away.</p>
          </div>
        </header>
      </div>
      {creator ? <PackagesEditor initial={initial} /> : <p>There is no creator page for you yet.</p>}
    </div>
  );
}
