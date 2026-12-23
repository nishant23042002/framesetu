/**
 * Registry of every placeholder that must be replaced before launch.
 * Mirrors PLACEHOLDERS.md (repository root). `pnpm build` with APP_ENV=production prints the
 * ones still open (scripts/print-placeholders.ts). About-page photograph slots are added in M2a.
 * M1b added provider.sms detail, taxonomy.* and demo.data.
 */
export type PlaceholderItem = {
  id: string;
  what: string;
  /** Where it is used in the build. */
  usedIn: string;
  /** Who has to supply it. */
  supplier: string;
  /** True until the real value is in place. */
  placeholder: boolean;
};

export const PLACEHOLDERS: readonly PlaceholderItem[] = [
  {
    id: "site.domain",
    what: "Real domain (now framesetu.example)",
    usedIn: "src/config/site.ts, metadata, sitemap, emails",
    supplier: "Client, through the owner",
    placeholder: true,
  },
  {
    id: "site.email",
    what: "Contact email (real: admin@velocityventuresgroup.in, supplied 2026-12-23)",
    usedIn: "src/config/site.ts, footer, Contact page, emails",
    supplier: "Client",
    placeholder: false,
  },
  {
    id: "site.phone",
    what: "Contact phone (real: +91 77439 31331, supplied 2026-12-23)",
    usedIn: "src/config/site.ts, footer, Contact page",
    supplier: "Client",
    placeholder: false,
  },
  {
    id: "site.whatsapp",
    what: "WhatsApp number (now +91 00000 00000)",
    usedIn: "src/config/site.ts, footer, Contact page",
    supplier: "Client",
    placeholder: true,
  },
  {
    id: "site.legalEntity",
    what: 'Legal entity name (now "FRAMESETU (placeholder)")',
    usedIn: "src/config/site.ts, footer, legal pages",
    supplier: "Client",
    placeholder: true,
  },
  {
    id: "site.social",
    what: "Social handles and links (now @framesetu, no links)",
    usedIn: "src/config/site.ts, footer, structured data",
    supplier: "Client",
    placeholder: true,
  },
  {
    id: "site.description",
    what: "Site description (draft English, owner may adjust)",
    usedIn: "src/config/site.ts, metadata",
    supplier: "Owner",
    placeholder: true,
  },
  {
    id: "legal.grievance",
    what: "Grievance contact for privacy requests (India DPDP Act)",
    usedIn: "Privacy page (M5b)",
    supplier: "Client, with a lawyer",
    placeholder: true,
  },
  {
    id: "provider.sms",
    what: "SMS or WhatsApp OTP provider (not chosen; needs a registered business entity). Built in M1b: the SmsProvider interface, DevOutbox and EmailCode; no real company is connected",
    usedIn: "src/lib/otp/registry.ts, /api/hooks/send-sms; fallback is email codes",
    supplier: "Owner decides; ask before any paid sign-up",
    placeholder: true,
  },
  {
    id: "provider.email",
    what: "Email sending account and the real sending domain",
    usedIn: "lib/mail (M4a)",
    supplier: "Owner (account), client (domain)",
    placeholder: true,
  },
  {
    id: "taxonomy.starter_lists",
    what: "Categories, 25 services, 14 styles, 15 occasions and the Maharashtra places are starter lists (app_settings taxonomy.confirmed_by_client = false)",
    usedIn: "supabase/seed/taxonomy",
    supplier: "Client confirms; local Marathi and Hindi names come later",
    placeholder: true,
  },
  {
    id: "taxonomy.budget_bands",
    what: "Budget bands are flagged drafts (is_draft = true, hidden from visitors in production)",
    usedIn: "supabase/seed/taxonomy/06_app_settings_and_budget_bands.sql, enquiry form and filter",
    supplier: "Client confirms real price ranges",
    placeholder: true,
  },
  {
    id: "demo.data",
    what: "Flagged demo accounts and 12 demo creators (3 per category): development and staging only; remove with pnpm db:purge-demo before launch",
    usedIn: "supabase/seed/demo",
    supplier: "Build agent made them; the owner purges before launch",
    placeholder: true,
  },
  ...(
    [
      ["about.story.background", "Opening background photograph"],
      ["about.beginning.candid", "Candid founders photograph"],
      ["about.founders.vijay-more.photo", "Vijay More portrait"],
      ["about.founders.bharat-thakre.photo", "Bharat Thakre portrait"],
      ["about.founders.nishant-sapkal.photo", "Nishant Sapkal portrait"],
      ["about.founders.group", "Group founders photograph"],
    ] as const
  ).map(([id, what]) => ({
    id,
    what,
    usedIn: "content/about",
    supplier: "Client, through the owner",
    placeholder: true,
  })),
  {
    id: "about.founders.bios",
    what: "Written founder stories",
    usedIn: "content/about/founders.en.ts and future story pages",
    supplier: "Founders, through the client",
    placeholder: true,
  },
  {
    id: "about.founders.social",
    what: "Founder social link addresses",
    usedIn: "content/about/founders.en.ts",
    supplier: "Founders",
    placeholder: true,
  },
  {
    id: "demo.art",
    what: "Generated gradient art standing in for real creator and place photographs",
    usedIn: "src/lib/art/gradients.ts and home page",
    supplier: "Approved creators and client",
    placeholder: true,
  },
];
