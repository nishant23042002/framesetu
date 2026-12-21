import { z } from "zod";

/**
 * Shape of the Our Story page's content (prompt 6A.5, BLUEPRINT 4.4). The words live in en.ts and
 * founders.en.ts; components receive typed props and hold no About copy. A headline may mark its
 * italic word with asterisks: "Bringing Stories *Together.*" (a test strips them before comparing).
 */
export const localeSchema = z.enum(["en", "mr", "hi"]);
export type ContentLocale = z.infer<typeof localeSchema>;

/** English is required; Marathi and Hindi slot in later. */
function localized<T extends z.ZodType>(inner: T) {
  return z.object({ en: inner, mr: inner.optional(), hi: inner.optional() });
}
export type Localized<T> = { en: T; mr?: T; hi?: T };

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");

/** One responsive picture file, made by the image build (BLUEPRINT 4.4). Not used until photographs exist. */
const imageVariant = z.object({
  url: z.string().min(1),
  width: z.number().int().positive(),
  type: z.enum(["image/avif", "image/webp", "image/jpeg"]),
});

export const imageSlotSchema = z
  .object({
    /** Also the key in PLACEHOLDERS.md, for example "about.founders.vijay-more.photo". */
    slotId: z.string().regex(/^about\.[a-z0-9.-]+$/),
    status: z.enum(["placeholder", "real"]),
    src: z.string().optional(),
    variants: z.array(imageVariant).optional(),
    blurDataUrl: z.string().optional(),
    alt: localized(z.string().min(1)).optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    /** 0 to 1, so every crop keeps the faces. */
    focal: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).optional(),
    /** True when the picture shows a person: then a consent date is required. */
    showsPeople: z.boolean().default(false),
    /** The date every person shown agreed to appear (YYYY-MM-DD). */
    consentOn: isoDate.optional(),
    credit: z.string().optional(),
  })
  .superRefine((slot, ctx) => {
    if (slot.status !== "real") return;
    if (!slot.src) ctx.addIssue({ code: "custom", message: "a real photograph needs src", path: ["src"] });
    if (!slot.alt)
      ctx.addIssue({ code: "custom", message: "a real photograph needs alt text", path: ["alt"] });
    if (!slot.width || !slot.height)
      ctx.addIssue({ code: "custom", message: "a real photograph needs width and height", path: ["width"] });
    if (slot.showsPeople && !slot.consentOn)
      ctx.addIssue({
        code: "custom",
        message: "a photograph of people needs the consent date",
        path: ["consentOn"],
      });
  });
export type ImageSlot = z.infer<typeof imageSlotSchema>;

export const founderSchema = z.object({
  /** Stable; used by /about/[slug] once a story exists. */
  slug: z.string().regex(/^[a-z0-9-]+$/),
  order: z.number().int(),
  name: z.string().min(1),
  roleTitle: localized(z.string().min(1)),
  /** A second line under the role, for example "Photography & Creator Partnerships". */
  roleFocus: localized(z.string().min(1)).optional(),
  intro: localized(z.string().min(1)),
  /** Written stories arrive later. Absent means there is no "Read story" control. */
  bio: localized(z.array(z.string().min(1)).min(1)).optional(),
  photo: imageSlotSchema,
  /** Only links the founder supplied. None exist yet; never guess an address. */
  links: z.array(z.object({ type: z.enum(["linkedin", "instagram", "website"]), url: z.url() })).optional(),
  /** Set by the owner. Production shows only approved founders. */
  approved: z.boolean(),
});
export type Founder = z.infer<typeof founderSchema>;

const paragraphs = localized(z.array(z.string().min(1)).min(1));
const text = localized(z.string().min(1));

export const aboutSchema = z.object({
  seo: z.object({ title: text, description: text }),
  story: z.object({ label: text, headline: text, subline: text, paragraphs, background: imageSlotSchema }),
  beginning: z.object({ label: text, headline: text, paragraphs, candid: imageSlotSchema }),
  vision: z.object({
    label: text,
    headline: text,
    paragraphs,
    points: z.array(z.object({ title: text, text })).min(1),
  }),
  founders: z.object({
    label: text,
    headline: text,
    subline: text,
    closingLine: text,
    groupPhoto: imageSlotSchema,
    people: z.array(founderSchema),
  }),
  /** The section has no small label in the approved design: its headline is the only heading text. */
  beliefs: z.object({ headline: text, items: z.array(z.object({ title: text, text })).min(1) }),
});
export type AboutContent = z.infer<typeof aboutSchema>;
