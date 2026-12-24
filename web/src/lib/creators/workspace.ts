import "server-only";
import type { Profile } from "@/config/creator-studio";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Taxonomy } from "./map-application";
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
  } | null;
  profile: Profile | null;
  services: string[];
  styles: string[];
  emailVerified: boolean;
  phoneVerified: boolean;
  items: { total: number; pending: number; approved: number; rejected: number };
  minItems: number;
  /** The primary place's slug, for the public address. */
  areaSlug: string | null;
};

export async function loadWorkspace(userId: string): Promise<Workspace> {
  const supabase = await createServerSupabase();
  const { data: creator } = await supabase
    .from("creators")
    .select(
      "id, slug, status, status_reason, verification_level, rights_declared_at, is_demo, business_name, tagline, about, languages, contact_email, public_details, private_details",
    )
    .eq("user_id", userId)
    .maybeSingle();

  const { data: prof } = await supabase.from("profiles").select("email_verified_at, phone_verified_at").eq("id", userId).maybeSingle();
  const { data: setting } = await supabase.from("app_settings").select("value").eq("key", "min_portfolio_items").maybeSingle();
  const minItems = Number(setting?.value ?? 8) || 8;

  const base = {
    emailVerified: Boolean(prof?.email_verified_at),
    phoneVerified: Boolean(prof?.phone_verified_at),
    minItems,
  };
  if (!creator) {
    return { creator: null, profile: null, services: [], styles: [], items: { total: 0, pending: 0, approved: 0, rejected: 0 }, areaSlug: null, ...base };
  }

  const [{ data: cc }, { data: cs }, { data: ca }, { data: items }] = await Promise.all([
    supabase.from("creator_categories").select("category_id").eq("creator_id", creator.id),
    supabase.from("creator_services").select("service_id").eq("creator_id", creator.id),
    supabase.from("creator_areas").select("location_id, is_primary").eq("creator_id", creator.id),
    supabase.from("portfolio_items").select("moderation_status").eq("creator_id", creator.id),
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
    },
    profile: opened.profile,
    services: opened.services,
    styles: opened.styles,
    items: {
      total: (items ?? []).filter((i) => ["pending", "approved", "processing"].includes(i.moderation_status)).length,
      pending: count("pending") + count("processing"),
      approved: count("approved"),
      rejected: count("rejected"),
    },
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
