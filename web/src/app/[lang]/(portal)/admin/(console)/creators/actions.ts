"use server";

import { field, isUuid, staffAction } from "@/lib/admin/guard";
import { done, refused, type ActionResult } from "@/lib/admin/result";
import { TOWN_DISTRICT } from "@/config/creator-studio";
import { areaSlug, slugify } from "@/lib/creators/application";
import { publicSiteChanged } from "@/lib/creators/revalidate";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { mobile10 } from "@/lib/studio-parse";

/**
 * The team's changes to a creator profile. Each checks the admin role again, acts with the admin's own session (the
 * database rules apply and the change is logged) and refreshes the public website when what it shows has changed.
 */
const TYPES = ["individual", "studio", "salon_parlour"] as const;
const LANGS = ["mr", "hi", "en", "kok", "gu"];
const KINDS = ["id", "portfolio_ownership", "reverse_image", "business_presence", "reference"];
const pageOf = (id: string) => `/admin/creators/${id}`;

type Public = { about?: { en?: string; mr?: string }; areas?: string[]; bases?: string[]; since?: string };

export async function saveCreatorAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That creator was not found.");
  const who = await staffAction("admin", pageOf(id));
  if (who.stop) return who.stop;
  const { db } = who;

  const businessName = field(data, "business_name", 120);
  const slug = field(data, "slug", 80).toLowerCase();
  const type = field(data, "type", 20) as (typeof TYPES)[number];
  if (businessName.length < 2) return refused("The business name is too short.");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return refused("The page address can only use small letters, numbers and single dashes.");
  if (!TYPES.includes(type)) return refused("Choose the type.");
  const email = field(data, "contact_email", 254).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return refused("That email address does not look right.");
  const yearsText = field(data, "experience_years", 3);
  const years = yearsText === "" ? null : Number(yearsText);
  if (years !== null && !(Number.isInteger(years) && years >= 0 && years <= 80)) return refused("Experience must be a number of years.");

  const { data: before } = await db.from("creators").select("lang, about, experience_years, public_details").eq("id", id).maybeSingle();
  if (!before) return refused("That creator is not there any more.");

  // ---- categories, services and places: change only what differs, so prices and service details survive ----
  const wantCats = data.getAll("category").map(String).filter(isUuid);
  const wantSvcs = data.getAll("service").map(String).filter(isUuid);
  const wantAreas = data.getAll("area").map(String).filter(isUuid);
  if (wantCats.length === 0) return refused("Keep at least one category.");
  const primary = field(data, "primary_area", 40);

  const [cats, svcs, areas, locations] = await Promise.all([
    db.from("creator_categories").select("category_id").eq("creator_id", id),
    db.from("creator_services").select("service_id, from_price_minor").eq("creator_id", id),
    db.from("creator_areas").select("location_id, is_primary").eq("creator_id", id),
    db.from("locations").select("id, slug, name"),
  ]);
  const hadCats = (cats.data ?? []).map((r) => r.category_id);
  const hadSvcs = (svcs.data ?? []).map((r) => r.service_id);
  const hadAreas = (areas.data ?? []).map((r) => r.location_id);

  // The words the creator's own editor and the public page read must say the same as the lists.
  const pub = { ...((before.public_details ?? {}) as Public) };
  const nameOf = (locId: string) => (locations.data?.find((l) => l.id === locId)?.name as { en?: string } | undefined)?.en ?? "";
  const gone = new Set(hadAreas.filter((a) => !wantAreas.includes(a)).map((a) => slugify(nameOf(a))));
  const added = wantAreas.filter((a) => !hadAreas.includes(a)).map(nameOf).filter(Boolean);
  if (gone.size || added.length) {
    pub.areas = [...(pub.areas ?? []).filter((t) => !gone.has(areaSlug(t))), ...added.map((n) => (n in TOWN_DISTRICT ? `T:${n}` : `D:${n}`))];
    pub.bases = (pub.bases ?? []).filter((b) => !gone.has(slugify(b)));
  }
  const about = field(data, "about", 4000);
  if (about !== (before.about ?? "")) {
    const key = before.lang === "mr" ? "mr" : "en";
    pub.about = { en: pub.about?.en ?? "", mr: pub.about?.mr ?? "", [key]: about };
  }
  if (years !== before.experience_years) pub.since = years === null ? "" : String(new Date().getFullYear() - years);

  const { error } = await db
    .from("creators")
    .update({
      business_name: businessName,
      slug,
      type,
      tagline: field(data, "tagline", 160) || null,
      about: about || null,
      experience_years: years,
      languages: data.getAll("language").map(String).filter((l) => LANGS.includes(l)),
      contact_email: email || null,
      public_details: pub as never,
    })
    .eq("id", id);
  if (error) return refused(error.code === "23505" ? "Another creator already uses that page address." : "It could not be saved. Please try again.");

  const failed: string[] = [];
  const check = (what: string, r: { error: unknown } | null) => {
    if (r?.error) failed.push(what);
  };
  const dropCats = hadCats.filter((c) => !wantCats.includes(c));
  const newCats = wantCats.filter((c) => !hadCats.includes(c));
  if (newCats.length) check("categories", await db.from("creator_categories").insert(newCats.map((category_id) => ({ creator_id: id, category_id }))));
  if (dropCats.length) check("categories", await db.from("creator_categories").delete().eq("creator_id", id).in("category_id", dropCats));

  const price = svcs.data?.find((s) => s.from_price_minor !== null)?.from_price_minor ?? null;
  const newSvcs = wantSvcs.filter((s) => !hadSvcs.includes(s));
  const dropSvcs = hadSvcs.filter((s) => !wantSvcs.includes(s));
  if (newSvcs.length) check("services", await db.from("creator_services").insert(newSvcs.map((service_id) => ({ creator_id: id, service_id, from_price_minor: price }))));
  if (dropSvcs.length) check("services", await db.from("creator_services").delete().eq("creator_id", id).in("service_id", dropSvcs));

  const newAreas = wantAreas.filter((a) => !hadAreas.includes(a));
  const dropAreas = hadAreas.filter((a) => !wantAreas.includes(a));
  if (dropAreas.length) check("places", await db.from("creator_areas").delete().eq("creator_id", id).in("location_id", dropAreas));
  if (newAreas.length) check("places", await db.from("creator_areas").insert(newAreas.map((location_id) => ({ creator_id: id, location_id, is_primary: false }))));
  const main = wantAreas.includes(primary) ? primary : wantAreas[0];
  if (main) {
    check("places", await db.from("creator_areas").update({ is_primary: false }).eq("creator_id", id).neq("location_id", main));
    check("places", await db.from("creator_areas").update({ is_primary: true }).eq("creator_id", id).eq("location_id", main));
  }

  publicSiteChanged();
  return failed.length ? refused(`Saved, except the ${[...new Set(failed)].join(" and ")}. Please try again.`) : done("Saved.");
}

/** While text messages are off, a person in the team confirms a mobile number by hand. Who and when are recorded. */
export async function confirmPhoneAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That creator was not found.");
  const clear = data.has("clear");
  const ten = mobile10(field(data, "phone", 20));
  if (!clear && !ten) return refused("Enter a 10-digit mobile number.");
  const who = await staffAction("admin", pageOf(id), { sensitive: true });
  if (who.stop) return who.stop;
  const { error } = await who.db
    .from("creators")
    .update(
      clear
        ? { confirmed_phone_e164: null, phone_confirmed_at: null, phone_confirmed_by: null }
        : { confirmed_phone_e164: `+91${ten}`, phone_confirmed_at: new Date().toISOString(), phone_confirmed_by: who.user.id },
    )
    .eq("id", id);
  return error ? refused("That could not be saved.") : done(clear ? "Confirmation removed." : "Mobile number marked as confirmed.");
}

/** Gives the Verified badge after real checks, with the method, the notes and an end date; or takes it back. */
export async function verificationAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That creator was not found.");
  const revoke = data.has("revoke");
  const kinds = data.getAll("kind").map(String).filter((k) => KINDS.includes(k));
  const method = field(data, "method", 200);
  const notes = field(data, "notes", 2000);
  if (!revoke && (kinds.length === 0 || method.length < 3)) return refused("Tick what you checked and say how you checked it.");
  const who = await staffAction("admin", pageOf(id), { sensitive: true });
  if (who.stop) return who.stop;
  const { db, user } = who;
  const now = new Date();

  const { data: request, error: requestError } = await db
    .from("verification_requests")
    .insert({ creator_id: id, status: revoke ? "revoked" : "verified", requested_at: now.toISOString(), decided_at: now.toISOString(), decided_by: user.id })
    .select("id")
    .single();
  if (requestError || !request) return refused("That could not be recorded. Please try again.");
  if (!revoke) {
    const { error } = await db.from("verification_checks").insert(
      kinds.map((kind, i) => ({ request_id: request.id, kind, result: "pass", method, checked_by: user.id, checked_at: now.toISOString(), private_notes: i === 0 ? notes || null : null })),
    );
    if (error) return refused("The checks could not be recorded. Please try again.");
  }

  const { data: setting } = await createAdminSupabase().from("app_settings").select("value").eq("key", "verification_recheck_months").maybeSingle();
  const months = Number(setting?.value) > 0 ? Number(setting?.value) : 12;
  const until = new Date(now);
  until.setMonth(until.getMonth() + months);
  const { error } = await db
    .from("creators")
    .update(
      revoke
        ? { verification_level: "listed", verified_at: null, verified_method: null, verified_until: null }
        : { verification_level: "verified", verified_at: now.toISOString(), verified_method: method, verified_until: until.toISOString() },
    )
    .eq("id", id);
  if (error) return refused("The badge could not be changed.");
  publicSiteChanged();
  return done(revoke ? "Verified badge removed." : "Marked as verified.");
}

/** Removes a creator profile and its photos. Refused by the database when there are payments on record. */
export async function deleteCreatorAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That creator was not found.");
  const reason = field(data, "reason", 300);
  if (reason.length < 3) return refused("Say why it is being deleted. It is written to the log.");
  const who = await staffAction("admin", pageOf(id), { sensitive: true });
  if (who.stop) return who.stop;

  const [{ data: items }, { data: creator }] = await Promise.all([
    who.db.from("portfolio_items").select("original_path, variants, before_path, after_path").eq("creator_id", id),
    who.db.from("creators").select("logo_path").eq("id", id).maybeSingle(),
  ]);
  const { error } = await who.db.rpc("admin_delete_creator", { p_creator: id, p_reason: reason });
  if (error) return refused(error.code === "23514" ? `${error.message}.` : "It could not be deleted. Please try again.");

  const storage = createAdminSupabase().storage;
  const originals = (items ?? []).map((i) => i.original_path).filter((p): p is string => !!p);
  const shown = (items ?? []).flatMap((i) => [...Object.values((i.variants ?? {}) as Record<string, string>), i.before_path, i.after_path]);
  const paths = [...shown, creator?.logo_path].filter((p): p is string => typeof p === "string" && p.length > 0);
  if (originals.length) await storage.from("portfolio-originals").remove(originals);
  if (paths.length) await storage.from("portfolio-public").remove(paths);
  publicSiteChanged();
  return done("Creator deleted. The account stays and the person can apply again.", "/admin/creators");
}
