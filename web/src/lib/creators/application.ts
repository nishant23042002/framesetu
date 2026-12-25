import { z } from "zod";
import type { Json } from "@/lib/supabase/database.types";
import { mobile10, parseAmount, looksLikePhone, yearsSince } from "@/lib/studio-parse";

/**
 * The Join as a Creator application: what the form sends, how it is checked, and how it becomes the columns of
 * public.creator_applications. Pure (no database, no cookies), so the same rules run in the browser, in the
 * server action and in the tests. Everything a person typed is kept in "payload"; the reviewer's filters are
 * real columns.
 *
 * Two schemas: `applicationSchema` reads a saved application (older ones do not have the newer answers), and
 * `submissionSchema` is what a new or re-sent application must satisfy.
 */

const text = (max: number) => z.string().trim().max(max);
const list = (max: number, each: number) => z.array(text(each)).max(max);

export const CRAFT_VALUES = ["photography", "videography", "makeup", "salon"] as const;

/** The kind of business, asked up front so the team never has to guess it. */
export const BUSINESS_TYPES = ["individual", "studio", "salon_parlour"] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];
export const BUSINESS_TYPE_LABEL: Record<BusinessType, string> = {
  individual: "Individual artist",
  studio: "Studio or agency",
  salon_parlour: "Salon or parlour",
};

export const DELIVERY_MODES = ["studio", "on_location", "home_visit"] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];
export const DELIVERY_LABEL: Record<DeliveryMode, string> = {
  studio: "At my studio or salon",
  on_location: "At the customer's venue",
  home_visit: "Home service",
};

/** Government IDs that may be named. Aadhaar is deliberately not one of them (BRIEF.md). */
export const ID_TYPES = ["driving_licence", "passport", "voter_id", "pan"] as const;
export type IdType = (typeof ID_TYPES)[number];
export const ID_TYPE_LABEL: Record<IdType, string> = {
  driving_licence: "Driving licence",
  passport: "Passport",
  voter_id: "Voter ID",
  pan: "PAN card",
};

/** Twelve digits written together or in fours: how an Aadhaar number looks. We never store one. */
export const looksLikeAadhaar = (value: string) => /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(value);

/** A public web address: with or without https://, but never a bare word or a local address. */
export function isPublicLink(value: string): boolean {
  const v = value.trim();
  if (!v || /\s/.test(v)) return false;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    return /^[^.]+(\.[^.]+)+$/.test(url.hostname) && !/^[\d.]+$/.test(url.hostname) && url.username === "";
  } catch {
    return false;
  }
}

/** True when at least one thing the team can open and look at was given. */
export function hasPublicWork(profile: { instagram: string; youtube: string; facebook: string }, workLinks: string[]): boolean {
  const instagram = profile.instagram.trim().replace(/^@/, "");
  return (
    /^[A-Za-z0-9._]{2,30}$/.test(instagram) ||
    [profile.instagram, profile.youtube, profile.facebook, ...workLinks].some(isPublicLink)
  );
}

export const profileSchema = z.object({
  crafts: z.array(z.enum(CRAFT_VALUES)).min(1, "Choose what you do").max(CRAFT_VALUES.length),
  business: text(120).min(2, "Enter your business or display name"),
  owner: text(120).min(2, "Enter a contact person"),
  email: text(254).toLowerCase(),
  phones: z
    .array(z.object({ number: text(20), call: z.boolean(), whatsapp: z.boolean() }))
    .min(1)
    .max(2),
  bases: list(2, 60).min(1, "Say where you are based"),
  areas: list(60, 80).min(1, "Choose where you work"),
  since: text(4),
  speciality: text(160),
  price: text(60),
  unit: text(20),
  quoteOnly: z.boolean(),
  languages: list(8, 30),
  about: z.object({ en: text(400), mr: text(400) }),
  story: text(300),
  team: text(3),
  instagram: text(100),
  youtube: text(200),
  facebook: text(200),
  gear: z.object({ cameras: list(20, 80), lenses: list(20, 80), lights: list(20, 80) }),
  teaches: z.boolean(),
  teachNote: text(300),
  courses: z.array(z.object({ id: text(12), name: text(80), length: text(40), fee: text(40) })).max(8),
  extras: z.record(z.string().max(40), z.union([z.string().max(200), z.boolean()])),
});

export const proofSchema = z.object({
  idType: z.union([z.literal(""), z.enum(ID_TYPES)]).default(""),
  idLast4: text(4).default(""),
  businessRef: text(80).default(""),
});
export type Proof = z.infer<typeof proofSchema>;
export const NO_PROOF: Proof = { idType: "", idLast4: "", businessRef: "" };

export const applicationSchema = z
  .object({
    profile: profileSchema,
    services: list(40, 80),
    styles: list(12, 40),
    workLinks: list(5, 300),
    note: text(500),
    type: z.enum(BUSINESS_TYPES).optional(),
    deliveryModes: z.array(z.enum(DELIVERY_MODES)).max(DELIVERY_MODES.length).default([]),
    studioAddress: text(200).default(""),
    proof: proofSchema.default(NO_PROOF),
    consents: z.object({ ownWork: z.literal(true), display: z.literal(true), terms: z.literal(true) }),
  })
  .superRefine((v, ctx) => {
    const p = v.profile;
    const first = p.phones[0]?.number ?? "";
    if (!mobile10(first)) ctx.addIssue({ code: "custom", path: ["profile", "phones"], message: "Enter a 10-digit mobile number" });
    if (p.phones[1]?.number && !mobile10(p.phones[1].number))
      ctx.addIssue({ code: "custom", path: ["profile", "phones"], message: "The second number is not a valid mobile number" });
    if (looksLikePhone(p.owner)) ctx.addIssue({ code: "custom", path: ["profile", "owner"], message: "Put a name in Contact person, not a number" });
    if (p.email && !z.email().safeParse(p.email).success) ctx.addIssue({ code: "custom", path: ["profile", "email"], message: "Enter a valid email address" });
    if (!p.quoteOnly && parseAmount(p.price) === null)
      ctx.addIssue({ code: "custom", path: ["profile", "price"], message: "Enter a starting price, or choose to quote each job" });
    if (v.services.length === 0) ctx.addIssue({ code: "custom", path: ["services"], message: "Choose at least one service" });
    if (p.since && yearsSince(p.since, 2100) === null) ctx.addIssue({ code: "custom", path: ["profile", "since"], message: "Enter the year you started" });
  });

/** The extra rules for sending an application now. */
export const submissionSchema = applicationSchema.superRefine((v, ctx) => {
  if (!v.type) ctx.addIssue({ code: "custom", path: ["type"], message: "Choose what kind of business you are" });
  if (v.deliveryModes.length === 0) ctx.addIssue({ code: "custom", path: ["deliveryModes"], message: "Say where you do the work" });
  const bad = v.workLinks.findIndex((l) => l !== "" && !isPublicLink(l));
  if (bad >= 0) ctx.addIssue({ code: "custom", path: ["workLinks"], message: `Link ${bad + 1} does not look like a web address` });
  if (!hasPublicWork(v.profile, v.workLinks))
    ctx.addIssue({ code: "custom", path: ["workLinks"], message: "Add at least one public link to your work, like Instagram, YouTube or your website" });
  const { idType, idLast4, businessRef } = v.proof;
  if (Boolean(idType) !== Boolean(idLast4) || (idLast4 && !/^[A-Za-z0-9]{4}$/.test(idLast4)))
    ctx.addIssue({ code: "custom", path: ["proof"], message: "Give the ID type and its last 4 characters together, or leave both empty" });
  if ([businessRef, v.note, v.studioAddress].some(looksLikeAadhaar))
    ctx.addIssue({ code: "custom", path: ["proof"], message: "Please do not send an Aadhaar number. Remove it and try again" });
});

export type ApplicationInput = z.infer<typeof applicationSchema>;

/** The columns of creator_applications for a checked application. */
export function toRow(input: ApplicationInput) {
  const p = input.profile;
  const phone = mobile10(p.phones[0]!.number)!;
  return {
    business_name: p.business,
    contact_name: p.owner,
    crafts: p.crafts,
    contact_phone: `+91${phone}`,
    contact_email: p.email || null,
    payload: input as unknown as NonNullable<Json>,
  };
}

/** The category slug in the database for each craft. */
export const CRAFT_CATEGORY: Record<(typeof CRAFT_VALUES)[number], string> = {
  photography: "photography",
  videography: "films-and-videography",
  makeup: "beauty-and-makeup",
  salon: "salon-and-beauty",
};

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** Locations are stored with slugs like "alibag". "T:Alibag" or "D:Raigad" -> "alibag", "raigad". */
export const areaSlug = (token: string) => slugify(token.replace(/^[DT]:/, ""));
