import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/config/env";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import { EMPTY_CATALOG, type LocalizedName, type RawCatalog } from "./types";

/**
 * Reads the public catalog for the home page. Only the public views are used for creators, places,
 * categories and work (public_categories, public_locations, public_creators, public_creator_categories,
 * public_creator_services, public_creator_areas, public_portfolio_items): they hide the contact fields
 * and apply the "fewer than N creators stays hidden" rule. Styles, services and category_styles have no
 * view; they are public-read taxonomy tables (anonymous visitors may select their active rows), so they
 * are read directly.
 *
 * The client keeps no session and sends no cookies, so the result is the same for everyone and can be
 * cached. Cached for an hour and tagged "catalog": an approval or edit (M3b onward) calls
 * revalidateTag("catalog") to refresh it at once. The build needs the local database running; without the
 * Supabase variables the sections simply render empty. Scripts that write straight to the database (such as
 * `pnpm db:sample`) do not call it, so their changes appear within the hour.
 */
export async function getCatalog(): Promise<RawCatalog> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  cacheTag("catalog");

  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return EMPTY_CATALOG;

  const db = createClient<Database>(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const [
    categories,
    locations,
    styles,
    categoryStyles,
    services,
    creators,
    creatorCategories,
    creatorServices,
    creatorAreas,
    portfolio,
  ] = await Promise.all([
    db.from("public_categories").select("id, slug, name, sort, creator_count").order("sort"),
    db.from("public_locations").select("id, parent_id, type, slug, name, sort, creator_count").order("sort"),
    db.from("styles").select("id, slug, name, sort").eq("active", true).order("sort"),
    db.from("category_styles").select("category_id, style_id"),
    db.from("services").select("id, category_id, slug, name, sort").eq("active", true).order("sort"),
    db
      .from("public_creators")
      .select("id, slug, business_name, verification_level, approved_at, is_demo, tagline, cover_item_id, styles:public_details->styles")
      .order("approved_at")
      .order("business_name"),
    db.from("public_creator_categories").select("creator_id, category_id"),
    db.from("public_creator_services").select("creator_id, service_id, from_price_minor"),
    db.from("public_creator_areas").select("creator_id, location_id, is_primary"),
    db.from("public_portfolio_items").select("id, creator_id, kind, variants", { count: "exact" }).order("sort").limit(1000),
  ]);

  const failed = [
    categories,
    locations,
    styles,
    categoryStyles,
    services,
    creators,
    creatorCategories,
    creatorServices,
    creatorAreas,
    portfolio,
  ].find((r) => r.error);
  if (failed?.error) throw new Error(`Could not read the public catalog: ${failed.error.message}`);

  const names = <T extends { name: unknown }>(rows: T[] | null) =>
    (rows ?? []).map((r) => ({ ...r, name: r.name as LocalizedName }));

  return {
    available: true,
    categories: names(categories.data),
    locations: names(locations.data).map((l) => ({ ...l, type: String(l.type) })),
    styles: names(styles.data),
    categoryStyles: categoryStyles.data ?? [],
    services: names(services.data),
    creators: (creators.data ?? []).map((c) => ({
      ...c,
      id: c.id!,
      slug: c.slug!,
      business_name: c.business_name!,
      is_demo: Boolean(c.is_demo),
      verification_level: c.verification_level as "listed" | "verified",
      styles: Array.isArray(c.styles) ? c.styles.filter((x): x is string => typeof x === "string") : [],
    })),
    creatorCategories: creatorCategories.data ?? [],
    creatorServices: creatorServices.data ?? [],
    creatorAreas: creatorAreas.data ?? [],
    portfolioItemCount: portfolio.count ?? 0,
    photos: (portfolio.data ?? []).flatMap((i) => {
      const v = (i.variants ?? {}) as Record<string, string>;
      const path = v.medium ?? v.thumb;
      return i.kind !== "video" && path && i.id && i.creator_id ? [{ id: i.id, creator_id: i.creator_id, path }] : [];
    }),
    locationTree: await placeTree(),
  };
}

/**
 * Which place sits inside which. The public view hides towns with too few creators, so their parents would be
 * lost; only the shape of the list is read here (ids), with the server's own access.
 */
async function placeTree(): Promise<{ id: string; parent_id: string | null }[]> {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) return [];
  const { data } = await createAdminSupabase().from("locations").select("id, parent_id");
  return data ?? [];
}
