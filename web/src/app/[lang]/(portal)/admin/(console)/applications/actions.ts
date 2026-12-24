"use server";

import { redirect } from "next/navigation";
import { requireFresh } from "@/lib/auth/guards";
import { applicationSchema, slugify } from "@/lib/creators/application";
import { mapApplication } from "@/lib/creators/map-application";
import { defaultLocale, isLocale, localizedPath } from "@/i18n/config";
import { createServerSupabase } from "@/lib/supabase/server";

const TYPES = ["individual", "studio", "salon_parlour"] as const;
type CreatorType = (typeof TYPES)[number];

/**
 * An admin decides an application: approve it, ask for changes, or decline it. Needs a fresh sign-in code
 * (the same rule as other sensitive staff actions). Approving creates the creator profile as a plain draft with
 * what the application says; it does not publish anything. Every decision is written to the audit log.
 */
export async function decideApplicationAction(formData: FormData): Promise<void> {
  // A Server Action cannot read the route's language, so the page sends it in a hidden field.
  const lang = String(formData.get("lang") ?? "");
  const locale = isLocale(lang) ? lang : defaultLocale;
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000);
  const type = (TYPES as readonly string[]).includes(String(formData.get("type"))) ? (String(formData.get("type")) as CreatorType) : "individual";
  const back = localizedPath(locale, `/admin/applications/${id}`);

  const admin = await requireFresh("admin", back, locale);
  // The admin's own session, so the audit log records who decided (the database rules still allow it: admin only).
  const db = await createServerSupabase();

  const { data: app } = await db.from("creator_applications").select("*").eq("id", id).maybeSingle();
  if (!app || !["submitted", "changes_requested"].includes(app.status)) redirect(`${back}?error=closed`);

  if ((decision === "changes" || decision === "decline") && note.length < 3) redirect(`${back}?error=note`);

  const now = new Date().toISOString();
  let creatorId: string | null = null;
  let status: "approved" | "changes_requested" | "declined";

  if (decision === "approve") {
    status = "approved";
    const parsed = applicationSchema.safeParse(app.payload);
    if (!parsed.success) redirect(`${back}?error=payload`);
    const input = parsed.data;

    const [{ data: categories }, { data: services }, { data: locations }] = await Promise.all([
      db.from("categories").select("id, slug"),
      db.from("services").select("id, category_id, slug, name"),
      db.from("locations").select("id, slug"),
    ]);
    const m = mapApplication(
      input,
      {
        categories: categories ?? [],
        services: (services ?? []).map((s) => ({ ...s, name: s.name as Record<string, string> })),
        locations: locations ?? [],
      },
      new Date().getFullYear(),
    );

    // A person can have only one creator profile; stop if there already is one.
    const { data: existing } = await db.from("creators").select("id").eq("user_id", app.user_id).maybeSingle();
    if (existing) redirect(`${back}?error=exists`);

    const base = slugify(app.business_name) || "creator";
    let created: { id: string } | null = null;
    for (let tries = 0; tries < 5 && !created; tries++) {
      const slug = tries === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
      const { data, error } = await db
        .from("creators")
        .insert({
          user_id: app.user_id,
          type,
          business_name: app.business_name,
          slug,
          tagline: m.creator.tagline,
          about: m.creator.about,
          lang: m.creator.lang,
          experience_years: m.creator.experience_years,
          languages: m.creator.languages,
          contact_email: m.creator.contact_email,
          rights_declared_at: app.rights_declared_at,
          rights_text_version: "application-v1",
        })
        .select("id")
        .single();
      if (data) created = data;
      else if (error?.code !== "23505") redirect(`${back}?error=create`);
    }
    if (!created) redirect(`${back}?error=create`);
    creatorId = created.id;

    if (m.categoryIds.length)
      await db.from("creator_categories").insert(m.categoryIds.map((category_id) => ({ creator_id: created.id, category_id })));
    if (m.serviceIds.length)
      await db.from("creator_services").insert(m.serviceIds.map((service_id) => ({ creator_id: created.id, service_id })));
    if (m.areaIds.length)
      await db.from("creator_areas").insert(m.areaIds.map((location_id, i) => ({ creator_id: created.id, location_id, is_primary: i === 0 })));
  } else if (decision === "changes") {
    status = "changes_requested";
  } else if (decision === "decline") {
    status = "declined";
  } else {
    redirect(`${back}?error=decision`);
  }

  await db
    .from("creator_applications")
    .update({ status, decision_note: note || null, reviewed_by: admin.id, reviewed_at: now, creator_id: creatorId })
    .eq("id", id);
  await db.rpc("log_admin_action", {
    p_action: `creator application ${status}`,
    p_target_type: "creator_application",
    p_target_id: id,
    p_after: { status, creator_id: creatorId },
  });

  redirect(`${localizedPath(locale, "/admin/applications")}?done=${status}`);
}
