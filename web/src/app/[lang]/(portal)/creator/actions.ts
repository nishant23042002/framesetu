"use server";

import { createHash } from "node:crypto";
import sharp, { type Metadata } from "sharp";
import { z } from "zod";
import { profileSchema } from "@/lib/creators/application";
import { PAGE_SECTIONS, readLayout } from "@/lib/creators/page-layout";
import { publicSiteChanged } from "@/lib/creators/revalidate";
import { parseVideoLink } from "@/lib/creators/video-link";
import { videoPoster } from "@/lib/creators/video-poster";
import { planSave } from "@/lib/creators/profile-rows";
import { loadTaxonomy } from "@/lib/creators/workspace";
import { getCurrentUser } from "@/lib/auth/user";
import { otpLimitsOn } from "@/lib/otp/limits";
import { parseAmount } from "@/lib/studio-parse";
import { currentSmsProvider } from "@/lib/otp/channels";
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
  // The website keeps its lists for a while; a change to a creator has to show at once.
  publicSiteChanged();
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
  if (error && currentSmsProvider() === "none" && /mobile number/i.test(error.message))
    return { ok: false, error: "Verify your email first. The team then calls you to confirm your mobile number, and you can send your page." };
  if (error) return { ok: false, error: error.message.replace(/^.*?:\s*/, "") || "Your page could not be sent yet." };
  return { ok: true };
}

// ---- photos -----------------------------------------------------------------------------------

const MAX_ITEMS = 60;
const MAX_VIDEOS = 12;
const MAX_BYTES = 12 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Step 1: a one-time address the browser can upload the photo to directly (so it never passes through our server's size limit). */
export async function startPhotoUploadAction(input: { type: string; size: number }): Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const ext = TYPES[input.type];
  if (!ext) return { ok: false, error: "Use a JPEG, PNG or WebP photo." };
  if (!(input.size > 0) || input.size > MAX_BYTES) return { ok: false, error: "Photos can be up to 12 MB." };
  const { count } = await ctx.supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("creator_id", ctx.creator.id).neq("kind", "video");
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
  if (error) return { ok: false, error: "We could not save that." };
  publicSiteChanged();
  return { ok: true };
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
  publicSiteChanged();
  return { ok: true };
}

// ---- videos and order --------------------------------------------------------------------------

/**
 * A video is a link to YouTube, Vimeo or Instagram. The server reads the link, keeps only the provider and the
 * video's id, and queues it for the team like a photo. (The database lets only the server write video fields.)
 */
export async function addVideoAction(input: unknown): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const parsed = z.object({ url: z.string().max(500), title: z.string().trim().min(3, "Give the video a short title.").max(300) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the link and the title." };
  const video = parseVideoLink(parsed.data.url);
  if (!video) return { ok: false, error: "Paste the link of one video from YouTube, Vimeo or Instagram." };

  const admin = createAdminSupabase();
  const mine = await admin.from("portfolio_items").select("video_provider, video_id").eq("creator_id", ctx.creator.id).eq("kind", "video");
  if ((mine.data?.length ?? 0) >= MAX_VIDEOS) return { ok: false, error: `You can add up to ${MAX_VIDEOS} videos.` };
  if (mine.data?.some((v) => v.video_provider === video.provider && v.video_id === video.id)) return { ok: false, error: "You have already added this video." };
  if (otpLimitsOn) {
    const { data } = await admin.rpc("check_rate_limit", { p_bucket: `upload:${ctx.user.id}`, p_max: 80, p_window: "1 day" });
    if (data !== true) return { ok: false, error: "That is a lot of uploads for one day. Please try again tomorrow." };
  }

  const itemId = crypto.randomUUID();
  const variants: Record<string, string> = {};
  const poster = await videoPoster(video);
  if (poster) {
    for (const [name, bytes] of Object.entries(poster)) {
      const path = `${ctx.creator.id}/${itemId}/${name}.webp`;
      const up = await admin.storage.from("portfolio-public").upload(path, bytes, { contentType: "image/webp", upsert: false });
      if (!up.error) variants[name] = path;
    }
  }
  const { data: last } = await admin.from("portfolio_items").select("sort").eq("creator_id", ctx.creator.id).order("sort", { ascending: false }).limit(1);
  const { error } = await admin.from("portfolio_items").insert({
    id: itemId,
    creator_id: ctx.creator.id,
    kind: "video",
    video_provider: video.provider,
    video_id: video.id,
    video_url: video.url,
    variants,
    width: 960,
    height: 540,
    alt_text: parsed.data.title,
    moderation_status: "pending",
    sort: (last?.[0]?.sort ?? 0) + 1,
  });
  if (error) {
    if (Object.values(variants).length) await admin.storage.from("portfolio-public").remove(Object.values(variants));
    return { ok: false, error: "We could not add that video. Please try again." };
  }
  return { ok: true };
}

/** The order the creator put their photos (or videos) in. Only their own rows can be moved. */
export async function reorderItemsAction(ids: unknown): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const parsed = z.array(z.uuid()).min(1).max(MAX_ITEMS + MAX_VIDEOS).safeParse(ids);
  if (!parsed.success) return { ok: false, error: "We could not save that order. Reload the page and try again." };
  const results = await Promise.all(
    parsed.data.map((id, sort) => ctx.supabase.from("portfolio_items").update({ sort: sort + 1 }).eq("id", id).eq("creator_id", ctx.creator.id)),
  );
  if (results.some((r) => r.error)) return { ok: false, error: "We could not save that order. Please try again." };
  publicSiteChanged();
  return { ok: true };
}

/**
 * The business logo or profile photo. The browser shrinks it to a small square first; the server still checks it
 * is a real picture, removes hidden details, and re-encodes it, so what is served is never the raw upload.
 */
export async function setLogoAction(form: FormData): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const file = form.get("logo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a picture first." };
  if (file.size > 600_000) return { ok: false, error: "That picture is too large. Please choose a smaller one." };
  let out: Buffer;
  try {
    out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 })
      .rotate()
      .resize(512, 512, { fit: "cover" })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    return { ok: false, error: "That file is not a picture we can read. Please use a JPG, PNG or WebP." };
  }
  const admin = createAdminSupabase();
  const path = `logos/${ctx.creator.id}-${Math.random().toString(36).slice(2, 10)}.webp`;
  const up = await admin.storage.from("portfolio-public").upload(path, out, { contentType: "image/webp", upsert: false });
  if (up.error) return { ok: false, error: "Could not save the picture. Please try again." };
  const { data: old } = await ctx.supabase.from("creators").select("logo_path").eq("id", ctx.creator.id).maybeSingle();
  const { error } = await ctx.supabase.from("creators").update({ logo_path: path }).eq("id", ctx.creator.id);
  if (error) {
    await admin.storage.from("portfolio-public").remove([path]);
    return { ok: false, error: "Could not save the picture. Please try again." };
  }
  if (old?.logo_path) await admin.storage.from("portfolio-public").remove([old.logo_path]);
  publicSiteChanged();
  return { ok: true };
}

export async function removeLogoAction(): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const { data: old } = await ctx.supabase.from("creators").select("logo_path").eq("id", ctx.creator.id).maybeSingle();
  const { error } = await ctx.supabase.from("creators").update({ logo_path: null }).eq("id", ctx.creator.id);
  if (error) return { ok: false, error: "Could not remove the picture." };
  if (old?.logo_path) await createAdminSupabase().storage.from("portfolio-public").remove([old.logo_path]);
  publicSiteChanged();
  return { ok: true };
}

// ---- what the creator decides about their page --------------------------------------------------

const layoutSchema = z.object({ order: z.array(z.enum(PAGE_SECTIONS)).max(PAGE_SECTIONS.length), hidden: z.array(z.enum(PAGE_SECTIONS)).max(PAGE_SECTIONS.length) });

/** Saves the order of the public page and which parts are left off it. */
export async function savePageLayoutAction(input: unknown): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const parsed = layoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "We could not save that order. Reload the page and try again." };
  const { error } = await ctx.supabase.from("creators").update({ page_layout: readLayout(parsed.data) }).eq("id", ctx.creator.id);
  if (error) return { ok: false, error: "We could not save your change. Please try again." };
  publicSiteChanged();
  return { ok: true };
}

/** The creator's own switch: off takes the page off the website, and nothing is deleted. */
export async function setPageVisibleAction(visible: boolean): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const { error } = await ctx.supabase
    .from("creators")
    .update({ paused_at: visible === true ? null : new Date().toISOString() })
    .eq("id", ctx.creator.id);
  if (error) return { ok: false, error: "We could not change that. Please try again." };
  publicSiteChanged();
  return { ok: true };
}

/** The photo at the top of the page: one of the creator's approved photos, or null for the first one. */
export async function setCoverAction(itemId: string | null): Promise<Result> {
  const ctx = await me();
  if (!ctx) return NOT_CREATOR;
  const id = z.uuid().nullable().safeParse(itemId);
  if (!id.success) return { ok: false, error: "That photo was not found." };
  // The database refuses a photo that is not this creator's, or not approved yet.
  const { error } = await ctx.supabase.from("creators").update({ cover_item_id: id.data }).eq("id", ctx.creator.id);
  if (error) return { ok: false, error: "We could not use that photo as your cover. Please try another." };
  publicSiteChanged();
  return { ok: true };
}
