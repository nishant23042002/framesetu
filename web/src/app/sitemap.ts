import type { MetadataRoute } from "next";
import { env, isProduction } from "@/config/env";
import { createAnonSupabase } from "@/lib/supabase/anon";

/**
 * The public pages worth listing: the home page, Our Story, Join, the browsing and help pages (not the
 * draft legal pages or the report form), and every approved creator (never a placeholder). Outside production the file is empty, like robots.txt: nothing should be indexed there.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isProduction) return [];
  const base = env.NEXT_PUBLIC_SITE_URL;
  const entries: MetadataRoute.Sitemap = [
    "/",
    "/about",
    "/join",
    "/discover",
    "/c/photography",
    "/c/films-and-videography",
    "/c/beauty-and-makeup",
    "/c/salon-and-beauty",
    "/trust",
    "/faq",
    "/contact",
  ].map((p) => ({ url: `${base}${p === "/" ? "" : p}` }));
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return entries;

  const db = createAnonSupabase();
  const { data: creators } = await db.from("public_creators").select("id, slug, approved_at, is_demo").eq("is_demo", false);
  const { data: areas } = await db.from("public_creator_areas").select("creator_id, location_id, is_primary").eq("is_primary", true);
  const { data: locs } = await db.from("public_locations").select("id, slug");
  const slugOf = new Map((locs ?? []).map((l) => [l.id, l.slug]));
  const areaOf = new Map((areas ?? []).map((a) => [a.creator_id, slugOf.get(a.location_id!)]));
  for (const l of locs ?? []) if (l.slug !== "india" && l.slug !== "maharashtra") entries.push({ url: `${base}/locations/${l.slug}` });
  for (const c of creators ?? []) {
    entries.push({ url: `${base}/creators/${areaOf.get(c.id!) ?? "raigad"}/${c.slug}`, lastModified: c.approved_at ?? undefined });
  }
  return entries;
}
