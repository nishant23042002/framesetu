"use server";

import { BLANK } from "@/config/creator-studio";
import { field, isUuid, staffAction } from "@/lib/admin/guard";
import { done, refused, type ActionResult } from "@/lib/admin/result";
import { applicationSchema, slugify } from "@/lib/creators/application";
import { planSave } from "@/lib/creators/profile-rows";
import { APPLICATION_STEPS, mergeChecks, readChecks } from "@/lib/creators/review";
import { parseAmount } from "@/lib/studio-parse";

/**
 * The team's work on a creator application. Every action checks the role again on the server, acts as that person (so
 * the database rules and the audit log apply) and answers instead of redirecting, so nothing typed is lost.
 * The notifications to the applicant are written by the database when the status changes.
 */
const TYPES = ["individual", "studio", "salon_parlour"] as const;
type CreatorType = (typeof TYPES)[number];
const OPEN = ["submitted", "changes_requested"];

const pageOf = (id: string) => `/admin/applications/${id}`;

export async function saveChecksAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That application was not found.");
  const who = await staffAction("admin", pageOf(id));
  if (who.stop) return who.stop;
  const { user, db } = who;

  const { data: app } = await db.from("creator_applications").select("verification_checks").eq("id", id).maybeSingle();
  if (!app) return refused("That application is not there any more.");
  const checks = mergeChecks(readChecks(app.verification_checks), data.getAll("check").map(String), user.id, new Date().toISOString());
  const { error } = await db.from("creator_applications").update({ verification_checks: checks as unknown as never }).eq("id", id);
  return error ? refused("The checklist could not be saved. Please try again.") : done("Checklist saved.");
}

export async function approveApplicationAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That application was not found.");
  const who = await staffAction("admin", pageOf(id), { sensitive: true });
  if (who.stop) return who.stop;
  const { user, db } = who;

  const { data: app } = await db.from("creator_applications").select("*").eq("id", id).maybeSingle();
  if (!app || !OPEN.includes(app.status)) return refused("This application has already been decided.");
  const parsed = applicationSchema.safeParse(app.payload);
  if (!parsed.success) return refused("The saved answers could not be read. Ask the creator to send it again.");
  const input = parsed.data;

  // What the reviewer may correct before the profile is made.
  const type = field(data, "type", 20) as CreatorType;
  if (!TYPES.includes(type)) return refused("Choose the type of profile.");
  const businessName = field(data, "business_name", 120);
  if (businessName.length < 2) return refused("The business name is too short.");
  const tagline = field(data, "tagline", 160);
  const about = field(data, "about", 4000);
  const categoryIds = data.getAll("category").map(String).filter(isUuid);
  const serviceIds = data.getAll("service").map(String).filter(isUuid);
  const areaIds = data.getAll("area").map(String).filter(isUuid);
  if (categoryIds.length === 0) return refused("Tick at least one category.");

  const { data: existing } = await db.from("creators").select("id").eq("user_id", app.user_id).maybeSingle();
  if (existing) return refused("This person already has a creator profile.");

  const [{ data: categories }, { data: services }, { data: locations }] = await Promise.all([
    db.from("categories").select("id, slug"),
    db.from("services").select("id, category_id, slug, name"),
    db.from("locations").select("id, slug"),
  ]);
  const full = { ...BLANK, ...input.profile };
  const plan = planSave(
    full,
    input.services,
    input.styles,
    {
      categories: categories ?? [],
      services: (services ?? []).map((s) => ({ ...s, name: s.name as Record<string, string> })),
      locations: locations ?? [],
    },
    new Date().getFullYear(),
    full.quoteOnly ? null : parseAmount(full.price),
  );
  const privateDetails = {
    ...plan.privateDetails,
    extras: { ...plan.privateDetails.extras, ...(input.studioAddress ? { studio: input.studioAddress } : {}) },
  };

  // While text messages are off, a person in the team can confirm the number by hand. It is recorded who did.
  const confirmPhone = data.get("phone_confirmed") === "on";

  const base = slugify(businessName) || "creator";
  let creatorId: string | null = null;
  for (let tries = 0; tries < 5 && !creatorId; tries++) {
    const slug = tries === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { data: created, error } = await db
      .from("creators")
      .insert({
        ...plan.columns,
        user_id: app.user_id,
        type,
        business_name: businessName,
        tagline: tagline || null,
        about: about || null,
        slug,
        public_details: plan.publicDetails as unknown as never,
        private_details: privateDetails as unknown as never,
        rights_declared_at: app.rights_declared_at,
        rights_text_version: "application-v1",
        ...(confirmPhone
          ? { confirmed_phone_e164: app.contact_phone, phone_confirmed_at: new Date().toISOString(), phone_confirmed_by: user.id }
          : {}),
      })
      .select("id")
      .single();
    if (created) creatorId = created.id;
    else if (error?.code !== "23505") break;
  }
  if (!creatorId) return refused("The profile could not be created. Please try again.");

  const creator_id = creatorId;
  const primaryFirst = [...plan.areaIds.filter((a) => areaIds.includes(a)), ...areaIds.filter((a) => !plan.areaIds.includes(a))];
  const inserts = await Promise.all([
    db.from("creator_categories").insert(categoryIds.map((category_id) => ({ creator_id, category_id }))),
    serviceIds.length
      ? db.from("creator_services").insert(
          serviceIds.map((service_id) => ({ creator_id, service_id, from_price_minor: plan.fromPriceMinor, delivery_modes: input.deliveryModes })),
        )
      : null,
    primaryFirst.length
      ? db.from("creator_areas").insert(primaryFirst.map((location_id, i) => ({ creator_id, location_id, is_primary: i === 0 })))
      : null,
  ]);
  const partly = inserts.some((r) => r?.error);

  const { error } = await db
    .from("creator_applications")
    .update({
      status: "approved",
      decision_note: field(data, "note", 1000) || null,
      section_feedback: {},
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      creator_id,
    })
    .eq("id", id);
  if (error) return refused("The profile was created, but the application could not be marked approved. Reload and check.");
  await db.rpc("log_admin_action", {
    p_action: "creator application approved",
    p_target_type: "creator_application",
    p_target_id: id,
    p_after: { status: "approved", creator_id },
  });
  return done(
    partly
      ? "Approved. Some services or areas could not be copied: check the creator's page."
      : "Approved. The draft profile is ready and the creator has been told.",
  );
}

export async function requestChangesAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That application was not found.");
  const note = field(data, "note", 1000);
  const feedback: Record<string, string> = {};
  for (const step of APPLICATION_STEPS) {
    const text = field(data, `feedback_${step.id}`, 500);
    if (text) feedback[step.id] = text;
  }
  if (note.length < 3 && Object.keys(feedback).length === 0) return refused("Say what should change: a note, or a comment on at least one step.");
  return close(id, "changes_requested", note, feedback, "Sent back. The creator can see what to change.");
}

export async function declineApplicationAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That application was not found.");
  const note = field(data, "note", 1000);
  if (note.length < 3) return refused("Give the reason. The creator reads it.");
  return close(id, "declined", note, {}, "Declined. The creator has been told why.");
}

async function close(
  id: string,
  status: "changes_requested" | "declined",
  note: string,
  feedback: Record<string, string>,
  message: string,
): Promise<ActionResult> {
  const who = await staffAction("admin", pageOf(id), { sensitive: true });
  if (who.stop) return who.stop;
  const { user, db } = who;
  const { data: changed, error } = await db
    .from("creator_applications")
    .update({ status, decision_note: note || null, section_feedback: feedback, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", id)
    .in("status", OPEN)
    .select("id");
  if (error) return refused("That could not be saved. Please try again.");
  if (!changed?.length) return refused("This application has already been decided.");
  await db.rpc("log_admin_action", {
    p_action: `creator application ${status}`,
    p_target_type: "creator_application",
    p_target_id: id,
    p_after: { status },
  });
  return done(message);
}

export async function deleteApplicationAction(data: FormData): Promise<ActionResult> {
  const id = field(data, "id", 40);
  if (!isUuid(id)) return refused("That application was not found.");
  const reason = field(data, "reason", 300);
  if (reason.length < 3) return refused("Say why it is being deleted. It is written to the log.");
  const who = await staffAction("admin", pageOf(id), { sensitive: true });
  if (who.stop) return who.stop;
  const { error } = await who.db.rpc("admin_delete_application", { p_application: id, p_reason: reason });
  return error ? refused("It could not be deleted. Please try again.") : done("Application deleted.", "/admin/applications");
}
