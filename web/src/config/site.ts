/**
 * Everything the client will supply later lives here, in one file (prompt section 1).
 * Each placeholder has an id; PLACEHOLDERS.md at the repository root lists the same ids, and
 * tests/unit/placeholders.test.ts fails if the two lists drift apart.
 * To replace a placeholder: change the value here, set `placeholder` to false in
 * placeholders.ts, and update PLACEHOLDERS.md.
 */
export const site = {
  name: "FRAMESETU",
  tagline: "Every Moment Deserves Its Frame.",
  /** Client descriptor (the logo kit's full lockup carries the same words). */
  descriptor: ["Photography", "Films", "Beauty", "Creative"],
  /** Short description for search results and sharing. DRAFT copy (owner, 2026-12-20), flagged in PLACEHOLDERS.md. */
  description:
    "Every Moment Deserves Its Frame. Discover and book photographers, film makers, makeup artists and salons in Raigad, Maharashtra, through their work.",

  // --- placeholders (see placeholders.ts) ---
  domain: "framesetu.example",
  // Real contact details, supplied by the client on 2026-12-23.
  email: "admin@velocityventuresgroup.in",
  phone: "+91 77439 31331",
  /** The same number as a link: tel:+917743931331. */
  phoneHref: "tel:+917743931331",
  whatsapp: "+91 00000 00000",
  legalEntity: "FRAMESETU (placeholder)",
  socialHandle: "@framesetu",
} as const;

/** "photography • films • beauty • creative" display string used in the eyebrow above the home headline. */
export const descriptorLine = site.descriptor.join(" • ");
