import type { Founder } from "./schema";

/**
 * The three founders as data (prompt 6A.5). Adding, removing or reordering a founder is a change to
 * this list, never to a component. All three are `approved: true` (owner, 2026-12-20: spelling, roles
 * and public listing confirmed). If a founder later withdraws, set that record's `approved` to false.
 *
 * Open items (PLACEHOLDERS.md): each portrait is a placeholder until a real, consented photograph
 * exists; `links` stay empty until the founders supply addresses (never guess one); `bio` is added when
 * the written stories arrive, and then the card shows "Read story".
 */
export const foundersEn: Founder[] = [
  {
    slug: "vijay-more",
    order: 1,
    name: "Vijay More",
    roleTitle: { en: "Founder & CEO" },
    intro: {
      en: "Leading the vision, business strategy, brand development and overall growth of FRAMESETU.",
    },
    photo: { slotId: "about.founders.vijay-more.photo", status: "placeholder", showsPeople: true },
    approved: true,
  },
  {
    slug: "bharat-thakre",
    order: 2,
    name: "Bharat Thakre",
    roleTitle: { en: "Co-Founder" },
    roleFocus: { en: "Photography & Creator Partnerships" },
    intro: {
      en: "Driving photographer relationships, creator onboarding and photography industry partnerships.",
    },
    photo: { slotId: "about.founders.bharat-thakre.photo", status: "placeholder", showsPeople: true },
    approved: true,
  },
  {
    slug: "nishant-sapkal",
    order: 3,
    name: "Nishant Sapkal",
    roleTitle: { en: "Co-Founder & CTO" },
    intro: {
      en: "Leading technology, platform development and digital innovation at FRAMESETU.",
    },
    photo: { slotId: "about.founders.nishant-sapkal.photo", status: "placeholder", showsPeople: true },
    approved: true,
  },
];
