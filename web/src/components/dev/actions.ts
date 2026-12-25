"use server";

import { devToolsOn } from "@/config/env";
import { applicationSchema, toRow, type ApplicationInput } from "@/lib/creators/application";
import { createAdminSupabase } from "@/lib/supabase/admin";

export type DevMessage = { id: string; channel: string; to: string; code: string; at: number };

/**
 * A developer's computer only: the latest "text messages" and emails the placeholder delivery wrote instead of
 * sending (the real site sends a real text message and has no such thing). The dev panel shows them like a phone
 * would. Returns an empty list on any public address without reading anything.
 */
export async function devInboxAction(): Promise<DevMessage[]> {
  if (!devToolsOn) return [];
  const { data } = await createAdminSupabase()
    .from("dev_outbox")
    .select("id, channel, recipient, code, created_at")
    .order("created_at", { ascending: false })
    .limit(4);
  return (data ?? []).map((m) => ({
    id: String(m.id),
    channel: m.channel,
    to: m.recipient,
    code: m.code,
    at: Date.parse(m.created_at),
  }));
}

export type DevApplicant = "pending" | "changes";

/** Two test numbers that cannot belong to a real person, one per state of an application. */
const APPLICANTS: Record<DevApplicant, { phone: string; name: string; business: string }> = {
  pending: { phone: "+910000000201", name: "Dev Applicant Pending", business: "Dev Studio Pending" },
  changes: { phone: "+910000000202", name: "Dev Applicant Changes", business: "Dev Studio Changes" },
};

/**
 * A developer's computer only: makes sure a test applicant exists with an application in the wanted state, so the
 * panel can sign in as them. The person is flagged as demo data (the database refuses that on the real site).
 */
export async function devApplicantAction(kind: DevApplicant): Promise<boolean> {
  if (!devToolsOn || !(kind in APPLICANTS)) return false;
  const who = APPLICANTS[kind];
  const db = createAdminSupabase();

  const { data: found } = await db.from("profiles").select("id").eq("phone_e164", who.phone).maybeSingle();
  let id = found?.id ?? null;
  if (!id) {
    const { data, error } = await db.auth.admin.createUser({ phone: who.phone, phone_confirm: true, user_metadata: { full_name: who.name } });
    if (error || !data.user) return false;
    id = data.user.id;
  }
  const marked = await db.from("profiles").update({ full_name: who.name, is_demo: true }).eq("id", id);
  if (marked.error) return false;

  // Once approved (by testing the console) they stay a creator; there is nothing to reset.
  const { data: creator } = await db.from("creators").select("id").eq("user_id", id).maybeSingle();
  if (creator) return true;

  const state =
    kind === "pending"
      ? { status: "submitted" as const, decision_note: null, section_feedback: {} }
      : {
          status: "changes_requested" as const,
          decision_note: "Please fix the two things marked below and send it again.",
          section_feedback: { price: "Is this price per event or per day? Please correct it.", work: "The link does not open. Add one we can look at." },
        };
  const { data: open } = await db
    .from("creator_applications")
    .select("id")
    .eq("user_id", id)
    .in("status", ["submitted", "changes_requested"])
    .maybeSingle();
  if (open) return !(await db.from("creator_applications").update(state).eq("id", open.id)).error;

  const input = sampleApplication(who);
  const { error } = await db.from("creator_applications").insert({
    ...toRow(input),
    ...state,
    user_id: id,
    rights_declared_at: new Date().toISOString(),
  });
  return !error;
}

function sampleApplication(who: { phone: string; name: string; business: string }): ApplicationInput {
  return applicationSchema.parse({
    profile: {
      crafts: ["photography"],
      business: who.business,
      owner: who.name,
      email: "",
      phones: [{ number: who.phone.slice(3), call: true, whatsapp: true }],
      bases: ["Alibag"],
      areas: ["T:Alibag", "D:Raigad"],
      since: "2019",
      speciality: "Weddings and pre-wedding shoots",
      price: "25000",
      unit: "per event",
      quoteOnly: false,
      languages: ["Marathi", "Hindi"],
      about: { en: "A sample application for testing the team console.", mr: "" },
      story: "",
      team: "2",
      instagram: "framesetu.sample",
      youtube: "",
      facebook: "",
      gear: { cameras: [], lenses: [], lights: [] },
      teaches: false,
      teachNote: "",
      courses: [],
      extras: {},
    },
    services: ["Wedding Photography"],
    styles: [],
    workLinks: ["https://example.com/sample-work"],
    note: "",
    type: "individual",
    deliveryModes: ["on_location"],
    consents: { ownWork: true, display: true, terms: true },
  });
}
