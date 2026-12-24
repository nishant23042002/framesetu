import { z } from "zod";
import type { Json } from "@/lib/supabase/database.types";
import { mobile10, parseAmount, looksLikePhone, yearsSince } from "@/lib/studio-parse";

/**
 * The Join as a Creator application: what the form sends, how it is checked, and how it becomes the columns of
 * public.creator_applications. Pure (no database, no cookies), so the same rules run in the browser, in the
 * server action and in the tests. Everything a person typed is kept in "payload"; the reviewer's filters are
 * real columns.
 */

const text = (max: number) => z.string().trim().max(max);
const list = (max: number, each: number) => z.array(text(each)).max(max);

export const CRAFT_VALUES = ["photography", "videography", "makeup"] as const;

export const profileSchema = z.object({
  crafts: z.array(z.enum(CRAFT_VALUES)).min(1, "Choose what you do").max(3),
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

export const applicationSchema = z
  .object({
    profile: profileSchema,
    services: list(40, 80),
    styles: list(12, 40),
    workLinks: list(5, 300),
    note: text(500),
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
