import "server-only";
import { env } from "@/config/env";
import { createAnonSupabase } from "@/lib/supabase/anon";
import type { PublicDetails } from "./profile-rows";

/**
 * One creator's public page, read only through the public views (the same door a visitor uses), so nothing
 * private can appear. Photos are the moderator-approved ones only.
 */
export type PublicCreator = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  about: string | null;
  isDemo: boolean;
  verified: boolean;
  experienceYears: number | null;
  languages: string[];
  details: Partial<PublicDetails>;
  categories: { slug: string; name: string }[];
  services: { name: string; fromPriceMinor: number | null }[];
  areaSlug: string;
  areas: { slug: string; name: string }[];
  photos: { id: string; alt: string; width: number | null; height: number | null; blur: string | null; src: Record<string, string> }[];
  packages: { id: string; name: string; description: string | null; priceMinor: number | null; inclusions: string[] }[];
};

const storageUrl = (path: string) => `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio-public/${path}`;

export async function loadPublicCreator(slug: string): Promise<PublicCreator | null> {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  const db = createAnonSupabase();
  const { data: c } = await db
    .from("public_creators")
    .select("id, slug, business_name, tagline, about, verification_level, experience_years, languages, is_demo, public_details")
    .eq("slug", slug)
    .maybeSingle();
  if (!c || !c.id) return null;

  const [cats, svcs, areas, items, packs] = await Promise.all([
    db.from("public_creator_categories").select("category_id").eq("creator_id", c.id),
    db.from("public_creator_services").select("service_id, from_price_minor").eq("creator_id", c.id),
    db.from("public_creator_areas").select("location_id, is_primary").eq("creator_id", c.id),
    db.from("public_portfolio_items").select("id, alt_text, variants, width, height, blur_data_url, sort").eq("creator_id", c.id).order("sort"),
    db.from("public_packages").select("id, name, description, price_minor, inclusions, sort").eq("creator_id", c.id).order("sort"),
  ]);
  const [catRows, svcRows, locRows] = await Promise.all([
    cats.data?.length ? db.from("public_categories").select("id, slug, name").in("id", cats.data.map((r) => r.category_id!)) : Promise.resolve({ data: [] }),
    svcs.data?.length ? db.from("services").select("id, name").in("id", svcs.data.map((r) => r.service_id!)) : Promise.resolve({ data: [] }),
    areas.data?.length ? db.from("public_locations").select("id, slug, name").in("id", areas.data.map((r) => r.location_id!)) : Promise.resolve({ data: [] }),
  ]);
  const en = (n: unknown) => ((n as Record<string, string>)?.en ?? "");
  const primary = areas.data?.find((a) => a.is_primary);
  const primarySlug = locRows.data?.find((l) => l.id === primary?.location_id)?.slug;

  return {
    id: c.id,
    slug: c.slug!,
    name: c.business_name!,
    tagline: c.tagline,
    about: c.about,
    isDemo: Boolean(c.is_demo),
    verified: c.verification_level === "verified",
    experienceYears: c.experience_years,
    languages: c.languages ?? [],
    details: (c.public_details ?? {}) as Partial<PublicDetails>,
    categories: (catRows.data ?? []).map((r) => ({ slug: r.slug!, name: en(r.name) })),
    services: (svcs.data ?? []).map((s) => ({ name: en(svcRows.data?.find((r) => r.id === s.service_id)?.name), fromPriceMinor: s.from_price_minor })).filter((s) => s.name),
    areaSlug: primarySlug ?? "raigad",
    areas: (locRows.data ?? []).map((l) => ({ slug: l.slug!, name: en(l.name) })),
    photos: (items.data ?? []).map((i) => ({
      id: i.id!,
      alt: i.alt_text ?? "",
      width: i.width,
      height: i.height,
      blur: i.blur_data_url,
      src: Object.fromEntries(Object.entries((i.variants ?? {}) as Record<string, string>).map(([k, v]) => [k, storageUrl(v)])),
    })),
    packages: (packs.data ?? []).map((p) => ({
      id: p.id!,
      name: p.name!,
      description: p.description,
      priceMinor: p.price_minor,
      inclusions: Array.isArray(p.inclusions) ? (p.inclusions as string[]) : [],
    })),
  };
}
