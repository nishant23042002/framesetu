import "server-only";
import type { Profile } from "@/config/creator-studio";
import { env } from "@/config/env";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Taxonomy } from "./map-application";
import { readLayout, type PageLayout } from "./page-layout";
import { profileFromRows } from "./profile-rows";

/**
 * What the creator area needs to know about the signed-in person's creator profile, read through their own
 * session (so the database rules decide what they can see). null creator means they have not been approved to
 * start a profile yet: an admin creates it when an application is approved.
 */
export type Workspace = {
  creator: {
    id: string;
    slug: string;
    status: "draft" | "pending" | "approved" | "rejected" | "suspended";
    statusReason: string | null;
    verification: "listed" | "verified";
    rightsDeclaredAt: string | null;
    isDemo: boolean;
    /** Public address of the business logo, or null. */
    logoUrl: string | null;
    /** The creator switched their own page off. */
    paused: boolean;
    layout: PageLayout;
    /** The photo chosen for the top of the page, or null for the first approved one. */
    coverId: string | null;
  } | null;
  /** Approved photos in page order: what the cover can be picked from. */
  photos: { id: string; alt: string; thumb: string; large: string }[];
  profile: Profile | null;
  services: string[];
  styles: string[];
  emailVerified: boolean;
  phoneVerified: boolean;
  /** Set when a person in the team confirmed the number by hand (only while text messages are off). */
  phoneConfirmed: boolean;
  /** The uploaded logo is not on the website until the team has looked at it. */
  logoWaiting: boolean;
  items: { total: number; pending: number; approved: number; rejected: number };
  minItems: number;
  /** Video links the team has approved (they are on the page, and are not counted as photos). */
  videos: number;
  /** The primary place's slug, for the public address. */
  areaSlug: string | null;
};

const storageUrl = (path: string) => `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/portfolio-public/${path}`;

export async function loadWorkspace(userId: string): Promise<Workspace> {
  const supabase = await createServerSupabase();
  const { data: creator } = await supabase
    .from("creators")
    .select(
      "id, slug, status, status_reason, verification_level, rights_declared_at, is_demo, logo_path, logo_reviewed_at, phone_confirmed_at, business_name, tagline, about, languages, contact_email, public_details, private_details, page_layout, cover_item_id, paused_at",
    )
    .eq("user_id", userId)
    .maybeSingle();

  const { data: prof } = await supabase.from("profiles").select("email_verified_at, phone_verified_at").eq("id", userId).maybeSingle();
  const { data: setting } = await supabase.from("app_settings").select("value").eq("key", "min_portfolio_items").maybeSingle();
  const minItems = Number(setting?.value ?? 8) || 8;

  const base = {
    emailVerified: Boolean(prof?.email_verified_at),
    phoneVerified: Boolean(prof?.phone_verified_at),
    phoneConfirmed: Boolean(creator?.phone_confirmed_at),
    logoWaiting: Boolean(creator?.logo_path && !creator.logo_reviewed_at && !creator.is_demo),
    minItems,
  };
  if (!creator) {
    return { creator: null, profile: null, services: [], styles: [], photos: [], items: { total: 0, pending: 0, approved: 0, rejected: 0 }, videos: 0, areaSlug: null, ...base };
  }

  const [{ data: cc }, { data: cs }, { data: ca }, { data: items }, { count: videos }] = await Promise.all([
    supabase.from("creator_categories").select("category_id").eq("creator_id", creator.id),
    supabase.from("creator_services").select("service_id").eq("creator_id", creator.id),
    supabase.from("creator_areas").select("location_id, is_primary").eq("creator_id", creator.id),
    // Photos only: video links are not counted towards the number a page needs, and cannot be a cover.
    supabase.from("portfolio_items").select("id, moderation_status, alt_text, variants").eq("creator_id", creator.id).neq("kind", "video").order("sort"),
    supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("creator_id", creator.id).eq("kind", "video").eq("moderation_status", "approved"),
  ]);
  // The service lists are shared reference data, not anyone's private rows. They are read with the server's own
  // access because the public views hide small towns, and the editor must still know every place and service.
  const lists = createAdminSupabase();
  const [{ data: cats }, { data: svcs }, { data: locs }] = await Promise.all([
    cc?.length ? lists.from("categories").select("id, slug").in("id", cc.map((r) => r.category_id)) : Promise.resolve({ data: [] }),
    cs?.length ? lists.from("services").select("id, name").in("id", cs.map((r) => r.service_id)) : Promise.resolve({ data: [] }),
    ca?.length ? lists.from("locations").select("id, slug").in("id", ca.map((r) => r.location_id)) : Promise.resolve({ data: [] }),
  ]);

  const opened = profileFromRows(
    creator,
    (cats ?? []).map((c) => c.slug),
    (svcs ?? []).map((s) => (s.name as Record<string, string>).en ?? ""),
  );
  const primary = ca?.find((a) => a.is_primary);
  const count = (s: string) => (items ?? []).filter((i) => i.moderation_status === s).length;
  return {
    creator: {
      id: creator.id,
      slug: creator.slug,
      status: creator.status,
      statusReason: creator.status_reason,
      verification: creator.verification_level,
      rightsDeclaredAt: creator.rights_declared_at,
      isDemo: creator.is_demo,
      logoUrl: creator.logo_path ? storageUrl(creator.logo_path) : null,
      paused: Boolean(creator.paused_at),
      layout: readLayout(creator.page_layout),
      coverId: creator.cover_item_id,
    },
    photos: (items ?? [])
      .filter((i) => i.moderation_status === "approved")
      .map((i) => {
        const v = (i.variants ?? {}) as Record<string, string>;
        const thumb = v.thumb ?? v.medium ?? v.large;
        const large = v.large ?? v.medium ?? v.thumb;
        return { id: i.id, alt: i.alt_text ?? "", thumb: thumb ? storageUrl(thumb) : "", large: large ? storageUrl(large) : "" };
      })
      .filter((p) => p.thumb),
    profile: opened.profile,
    services: opened.services,
    styles: opened.styles,
    items: {
      total: (items ?? []).filter((i) => ["pending", "approved", "processing"].includes(i.moderation_status)).length,
      pending: count("pending") + count("processing"),
      approved: count("approved"),
      rejected: count("rejected"),
    },
    videos: videos ?? 0,
    areaSlug: (locs ?? []).find((l) => l.id === primary?.location_id)?.slug ?? null,
    ...base,
  };
}

export async function loadTaxonomy(): Promise<Taxonomy> {
  const supabase = createAdminSupabase();
  const [{ data: categories }, { data: services }, { data: locations }] = await Promise.all([
    supabase.from("categories").select("id, slug"),
    supabase.from("services").select("id, category_id, slug, name"),
    supabase.from("locations").select("id, slug"),
  ]);
  return {
    categories: categories ?? [],
    services: (services ?? []).map((s) => ({ ...s, name: s.name as Record<string, string> })),
    locations: locations ?? [],
  };
}
