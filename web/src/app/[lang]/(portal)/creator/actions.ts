"use server";

import { createHash } from "node:crypto";
import sharp, { type Metadata } from "sharp";
import { z } from "zod";
import { profileSchema } from "@/lib/creators/application";
import { planSave } from "@/lib/creators/profile-rows";
import { loadTaxonomy } from "@/lib/creators/workspace";
import { getCurrentUser } from "@/lib/auth/user";
import { otpLimitsOn } from "@/lib/otp/limits";
import { parseAmount } from "@/lib/studio-parse";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

export type Result = { ok: true } | { ok: false; error: string };

async function me() {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createServerSupabase();
  const { data: creator } = await supabase.from("creators").select("id, status").eq("user_id", user.id).maybeSingle();
  return creator ? { user, supabase, creator } : null;
}
const NOT_CREATOR = { ok: false, error: "There is no creator profile for you yet. The team creates it when your application is approved.",
} as const;

// ---- the profile ------------------------------------------------------------------------------

const saveSchema = z.object({
  profile: profileSchema
    .partial()
    .required({ business: true, crafts: true })
    .extend({ business: z.string().trim().min(2, "Enter your business or display name").max(120) }),
  services: z.array(z.string().trim().max(80)).max(40),
  styles: z.array(z.string().trim().max(40)).max(12),
});

/** Saves the creator's own profile. Status, verification and approval cannot be changed from here: the database refuses. */
export async function saveProfileAction(input: unknown): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Some answers could not be saved." };
  const { profile, services, styles } = parsed.data;

  const full = { ...(await import("@/config/creator-studio")).BLANK, ...profile };
  const tax = await loadTaxonomy();
  const plan = planSave(full, services, styles, tax, new Date().getFullYear(), parseAmount(full.price));
  const { supabase, creator } = ctx;

  const { error } = await supabase
    .from("creators")
    .update({
      ...plan.columns,
      public_details: plan.publicDetails as never,
      private_details: plan.privateDetails as never,
    })
    .eq("id", creator.id);
  if (error) return { ok: false, error: "We could not save your profile. Please try again." };

  // Replace the children: categories, services (with the starting price as "from"), places.
  const replace = async (table: "creator_categories" | "creator_services" | "creator_areas", rows: Record<string, unknown>[]) => {
    const del = await supabase.from(table).delete().eq("creator_id", creator.id);
    if (del.error) return false;
    if (rows.length === 0) return true;
    const ins = await supabase.from(table).insert(rows as never);
    return !ins.error;
  };
  const okCats = await replace("creator_categories", plan.categoryIds.map((category_id) => ({ creator_id: creator.id, category_id })));
  const okSvcs = await replace("creator_services", plan.serviceIds.map((service_id) => ({ creator_id: creator.id, service_id, from_price_minor: plan.fromPriceMinor })));
  const okAreas = await replace("creator_areas", plan.areaIds.map((location_id, i) => ({ creator_id: creator.id, location_id, is_primary: i === 0 })));
  if (!okCats || !okSvcs || !okAreas) return { ok: false, error: "Your details were saved, but your services or places could not be. Please save again." };
  return { ok: true };
}

// ---- email check ------------------------------------------------------------------------------

/** Sends a 6-digit code to the email address. Supabase sends it; the person types it back. */
export async function sendEmailCodeAction(email: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const parsed = z.email().safeParse(email.trim().toLowerCase());
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };
  if (otpLimitsOn) {
    const { data } = await createAdminSupabase().rpc("check_rate_limit", { p_bucket: `email-verify:${user.id}`, p_max: 5, p_window: "1 hour" });
    if (data !== true) return { ok: false, error: "Too many codes were asked for. Please try again in an hour." };
  }
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.updateUser({ email: parsed.data });
  if (error) return { ok: false, error: "We could not send the code. Check the address and try again." };
  return { ok: true };
}

export async function verifyEmailCodeAction(email: string, code: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const token = code.replace(/\D/g, "");
  if (token.length !== 6) return { ok: false, error: "Enter the 6-digit code." };
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: "email_change" });
  if (error) return { ok: false, error: "That code is not right, or it has expired. Check it, or ask for a new one." };
  return { ok: true };
}

// ---- send the page for approval ---------------------------------------------------------------

/** The rights wording the creator accepts. The database function refuses to submit without it. */
export async function acceptRightsAction(): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const { error } = await ctx.supabase
    .from("creators")
    .update({ rights_declared_at: new Date().toISOString(), rights_text_version: "creator-rights-v1" })
    .eq("id", ctx.creator.id);
  return error ? { ok: false, error: "We could not save your confirmation. Please try again." } : { ok: true };
}

export async function submitForApprovalAction(): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const { error } = await ctx.supabase.rpc("submit_creator_for_approval");
  if (error) return { ok: false, error: error.message.replace(/^.*?:\s*/, "") || "Your page could not be sent yet." };
  return { ok: true };
}

// ---- photos -----------------------------------------------------------------------------------

const MAX_ITEMS = 60;
const MAX_BYTES = 12 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Step 1: a one-time address the browser can upload the photo to directly (so it never passes through our server's size limit). */
export async function startPhotoUploadAction(input: { type: string; size: number }): Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const ext = TYPES[input.type];
  if (!ext) return { ok: false, error: "Use a JPEG, PNG or WebP photo." };
  if (!(input.size > 0) || input.size > MAX_BYTES) return { ok: false, error: "Photos can be up to 12 MB." };
  const { count } = await ctx.supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("creator_id", ctx.creator.id);
  if ((count ?? 0) >= MAX_ITEMS) return { ok: false, error: `You can have up to ${MAX_ITEMS} photos.` };
  if (otpLimitsOn) {
    const { data } = await createAdminSupabase().rpc("check_rate_limit", { p_bucket: `upload:${ctx.user.id}`, p_max: 80, p_window: "1 day" });
    if (data !== true) return { ok: false, error: "That is a lot of photos for one day. Please try again tomorrow." };
  }
  const path = `${ctx.creator.id}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await createAdminSupabase().storage.from("portfolio-originals").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "We could not start the upload. Please try again." };
  return { ok: true, path, token: data.token };
}

const VARIANTS = [
  ["thumb", 480],
  ["medium", 960],
  ["large", 1600],
] as const;

/** Step 2: the photo is uploaded. Read it, check it, make the website copies, and queue it for the moderators. */
export async function finishPhotoUploadAction(input: { path: string; alt: string }): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const { creator } = ctx;
  if (!input.path.startsWith(`${creator.id}/`) || input.path.includes("..")) return { ok: false, error: "That upload does not belong to you." };
  const alt = input.alt.trim().slice(0, 300);
  if (alt.length < 3) return { ok: false, error: "Describe the photo in a few words. It helps people who cannot see it, and the team needs it to approve the photo." };

  const admin = createAdminSupabase();
  const original = await admin.storage.from("portfolio-originals").download(input.path);
  if (original.error || !original.data) return { ok: false, error: "We could not read the uploaded photo. Please try again." };
  const bytes = Buffer.from(await original.data.arrayBuffer());

  const fail = async (error: string): Promise<Result> => {
    await admin.storage.from("portfolio-originals").remove([input.path]);
    return { ok: false, error };
  };

  let meta: Metadata;
  try {
    meta = await sharp(bytes).metadata();
  } catch {
    return fail("That file is not a photo we can read.");
  }
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format) || !meta.width || !meta.height) return fail("Use a JPEG, PNG or WebP photo.");
  if (Math.max(meta.width, meta.height) < 800) return fail("This photo is too small. Use one at least 800 pixels on the long side.");
  if (meta.width * meta.height > 80_000_000) return fail("This photo is too large to process. Please resize it a little.");

  const hash = createHash("sha256").update(bytes).digest("hex");
  const { data: dup } = await admin.from("portfolio_items").select("id").eq("creator_id", creator.id).eq("content_hash", hash).limit(1);
  if (dup && dup.length > 0) return fail("You have already uploaded this photo.");

  const itemId = crypto.randomUUID();
  const variants: Record<string, string> = {};
  try {
    // rotate() applies the phone's orientation; sharp drops location and camera details when it re-encodes.
    const base = sharp(bytes).rotate();
    for (const [name, width] of VARIANTS) {
      const out = await base.clone().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      const path = `${creator.id}/${itemId}/${name}.webp`;
      const up = await admin.storage.from("portfolio-public").upload(path, out, { contentType: "image/webp", upsert: false });
      if (up.error) throw up.error;
      variants[name] = path;
    }
    const blur = await sharp(bytes).rotate().resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
    const sized = await sharp(bytes).rotate().metadata();
    const { data: last } = await admin.from("portfolio_items").select("sort").eq("creator_id", creator.id).order("sort", { ascending: false }).limit(1);
    const { error } = await admin.from("portfolio_items").insert({
      id: itemId,
      creator_id: creator.id,
      kind: "image",
      original_path: input.path,
      variants,
      width: sized.width ?? meta.width,
      height: sized.height ?? meta.height,
      blur_data_url: `data:image/webp;base64,${blur.toString("base64")}`,
      alt_text: alt,
      content_hash: hash,
      moderation_status: "pending",
      sort: (last?.[0]?.sort ?? 0) + 1,
    });
    if (error) throw error;
  } catch {
    await admin.storage.from("portfolio-public").remove(Object.values(variants));
    return fail("We could not process that photo. Please try another.");
  }
  return { ok: true };
}

export async function updatePhotoAltAction(id: string, alt: string): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const text = alt.trim().slice(0, 300);
  if (text.length < 3) return { ok: false, error: "Describe the photo in a few words." };
  const { error } = await ctx.supabase.from("portfolio_items").update({ alt_text: text }).eq("id", id).eq("creator_id", ctx.creator.id);
  return error ? { ok: false, error: "We could not save that." } : { ok: true };
}

export async function deletePhotoAction(id: string): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const admin = createAdminSupabase();
  const { data: item } = await admin.from("portfolio_items").select("id, creator_id, original_path, variants").eq("id", id).maybeSingle();
  if (!item || item.creator_id !== ctx.creator.id) return { ok: false, error: "That photo was not found." };
  const { error } = await admin.from("portfolio_items").delete().eq("id", id);
  if (error) return { ok: false, error: "We could not remove that photo." };
  if (item.original_path) await admin.storage.from("portfolio-originals").remove([item.original_path]);
  const paths = Object.values((item.variants ?? {}) as Record<string, string>);
  if (paths.length) await admin.storage.from("portfolio-public").remove(paths);
  return { ok: true };
}
