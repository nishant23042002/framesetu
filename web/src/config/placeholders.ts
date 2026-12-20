/**
 * Registry of every placeholder that must be replaced before launch.
 * Mirrors PLACEHOLDERS.md (repository root). `pnpm build` with APP_ENV=production prints the
 * ones still open (scripts/print-placeholders.ts). About-page photograph slots are added in M2a.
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
    what: "Contact email (now hello@framesetu.example)",
    usedIn: "src/config/site.ts, footer, Contact page, emails",
    supplier: "Client",
    placeholder: true,
  },
  {
    id: "site.phone",
    what: "Contact phone (now +91 00000 00000)",
    usedIn: "src/config/site.ts, footer, Contact page",
    supplier: "Client",
    placeholder: true,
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
    what: "SMS or WhatsApp OTP provider (not chosen; needs a registered business entity)",
    usedIn: "lib/otp (M1b); fallback is email codes",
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
];
