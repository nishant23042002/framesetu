import "server-only";
import { env } from "@/config/env";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** What the team needs to know about creators before deciding. Only call after checking the role. */
export type CreatorFacts = {
  approved: number;
  waiting: number;
  thumbs: string[];
  packages: number;
  emailVerified: boolean;
  phoneByCode: boolean;
  areaSlug: string | null;
  /** End of the plan that is running now, or null. */
  paidUntil: string | null;
};

export const publicImage = (path: string) => `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio-public/${path}`;

export async function minPortfolioItems(): Promise<number> {
  const { data } = await createAdminSupabase().from("app_settings").select("value").eq("key", "min_portfolio_items").maybeSingle();
  const n = Number(data?.value);
  return Number.isFinite(n) && n > 0 ? n : 8;
}

export async function creatorFacts(creators: { id: string; user_id: string }[]): Promise<Map<string, CreatorFacts>> {
  const out = new Map<string, CreatorFacts>();
  if (creators.length === 0) return out;
  const db = createAdminSupabase();
  const ids = creators.map((c) => c.id);
  const now = new Date().toISOString();
  const [{ data: items }, { data: packages }, { data: profiles }, { data: areas }, { data: plans }] = await Promise.all([
    db.from("portfolio_items").select("creator_id, moderation_status, variants, kind").in("creator_id", ids).order("sort"),
    db.from("packages").select("creator_id").in("creator_id", ids),
    db.from("profiles").select("id, email_verified_at, phone_verified_at").in("id", creators.map((c) => c.user_id)),
    db.from("creator_areas").select("creator_id, is_primary, locations(slug)").in("creator_id", ids).eq("is_primary", true),
    db.from("creator_subscriptions").select("creator_id, ends_at").in("creator_id", ids).lte("starts_at", now).gt("ends_at", now),
  ]);
  for (const c of creators) {
    const all = (items ?? []).filter((i) => i.creator_id === c.id);
    const mine = all.filter((i) => i.kind !== "video");
    const profile = (profiles ?? []).find((p) => p.id === c.user_id);
    const primary = (areas ?? []).find((a) => a.creator_id === c.id);
    const ends = (plans ?? []).filter((p) => p.creator_id === c.id).map((p) => p.ends_at).sort();
    out.set(c.id, {
      approved: mine.filter((i) => i.moderation_status === "approved").length,
      // Video links wait for the team too.
      waiting: all.filter((i) => i.moderation_status === "pending").length,
      thumbs: mine
        .filter((i) => i.moderation_status === "approved")
        .map((i) => (i.variants as Record<string, string> | null)?.thumb)
        .filter((t): t is string => !!t)
        .slice(0, 8),
      packages: (packages ?? []).filter((p) => p.creator_id === c.id).length,
      emailVerified: Boolean(profile?.email_verified_at),
      phoneByCode: Boolean(profile?.phone_verified_at),
      areaSlug: (primary?.locations as { slug?: string } | null)?.slug ?? null,
      paidUntil: ends.at(-1) ?? null,
    });
  }
  return out;
}
