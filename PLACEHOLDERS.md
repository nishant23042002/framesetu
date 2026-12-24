# PLACEHOLDERS

The single list to clear before launch. Nothing here is real yet. Every item is also shown as a
flagged stand-in in the build, never as if it were final.

How it is kept current:
- Site-wide items (the first table) live in code in `web/src/config/placeholders.ts` and `web/src/config/site.ts`.
  `web/tests/unit/placeholders.test.ts` fails if this file and the code disagree.
- A production build (`APP_ENV=production pnpm build`) prints every site-wide item still open.
- Our Story photo slots and open text items also live in the code registry.

Last updated: 2026-12-23 (contact email and phone are now real).

## Site-wide

| Id | What | Used in | Supplied by | Status |
|---|---|---|---|---|
| `site.domain` | Real domain (now `framesetu.example`) | `site.ts`, metadata, sitemap, emails | Client, through the owner | open |
| `site.email` | Contact email (real: `admin@velocityventuresgroup.in`, supplied 2026-12-23) | `site.ts`, footer, Contact page, emails | Client | done |
| `site.phone` | Contact phone (real: `+91 77439 31331`, supplied 2026-12-23) | `site.ts`, footer, Contact page | Client | done |
| `site.whatsapp` | WhatsApp number (now `+91 00000 00000`) | `site.ts`, footer, Contact page | Client | open |
| `site.legalEntity` | Legal entity name (now "FRAMESETU (placeholder)") | `site.ts`, footer, legal pages | Client | open |
| `site.social` | Social handles and links (now `@framesetu`, no links) | `site.ts`, footer, structured data | Client | open |
| `site.description` | Site description (draft English; the owner may adjust) | `site.ts`, metadata | Owner | open |
| `legal.grievance` | Grievance contact for privacy requests (India DPDP Act) | Privacy page (M5b) | Client, with a lawyer | open |
| `provider.sms` | SMS provider for sign-in codes. **The production layer is built** (Twilio, and a settings-driven gateway for any Indian SMS company, `src/lib/otp/providers/`); development keeps the outbox. Still open: the owner chooses a company, completes the telecom DLT registration, and fills in the settings; the gateway request must be checked against that company's documentation | `src/lib/otp/registry.ts`, `src/lib/otp/sms-config.ts`, `web/.env.example`, `/api/hooks/send-sms` | Owner decides; ask before any paid sign-up | open |
| `provider.email` | Email sending account and the real sending domain | `lib/mail` (M4a) | Owner (account), client (domain) | open |
| `taxonomy.starter_lists` | Categories, 25 services, 14 styles, 15 occasions and the Maharashtra places are starter lists (`app_settings` `taxonomy.confirmed_by_client` = false) | `supabase/seed/taxonomy` | Client confirms; local Marathi and Hindi names come later | open |
| `taxonomy.budget_bands` | Budget bands are flagged drafts (`is_draft = true`; hidden from visitors in production) | `supabase/seed/taxonomy/06_app_settings_and_budget_bands.sql`, enquiry form and filter | Client confirms real price ranges | open |
| `demo.data` | Flagged demo accounts and 12 demo creators (3 per category). Development and staging only; `pnpm db:purge-demo` removes them before launch | `supabase/seed/demo` | Build agent made them; the owner purges before launch | open |
| `demo.art` | Generated gradient art standing in for real creator and place photographs; no stock images or faces | Home page | Approved creators and client | open |

## Our Story page: photograph slots (built in M2a)

Specs and consent rules: prompt section 6A.6. Until a real photograph exists, every slot is a flagged
neutral placeholder (never stock photographs, AI faces or silhouettes). Each real photograph needs every
person's consent to appear with name and role, the photograph owner's permission, the consent date, and
written alt text.

| Slot | What | Ratio and minimum size | Stand-in today | Supplied by | Consent recorded | Alt text written |
|---|---|---|---|---|---|---|
| `about.story.background` | One large team or photography background | 16:9, 2560 x 1440 px | midnight gradient with brackets | Client, through the owner | no | no |
| `about.beginning.candid` | Candid photograph of the founders discussing or working | 3:2, 2400 x 1600 px | neutral frame | Client, through the owner | no | no |
| `about.founders.vijay-more.photo` | Portrait of Vijay More | 4:5, 1600 x 2000 px | initials tile "VM" | Client, through the owner | no | no |
| `about.founders.bharat-thakre.photo` | Portrait of Bharat Thakre | 4:5, 1600 x 2000 px | initials tile "BT" | Client, through the owner | no | no |
| `about.founders.nishant-sapkal.photo` | Portrait of Nishant Sapkal | 4:5, 1600 x 2000 px | initials tile "NS" | Client, through the owner | no | no |
| `about.founders.group` | Group photograph of all three founders | 3:2, 2400 x 1600 px | neutral frame | Client, through the owner | no | no |

## Our Story page: open text items

| Item | Needed for | Supplied by | Status |
|---|---|---|---|
| `about.founders.bios` | The "Read story" control and `/about/[slug]` pages | The three founders, through the client and owner | open (no date) |
| `about.founders.social` | The links row on each founder card | The three founders | open (none supplied; never guess an address) |

## Other open items (from BRIEF.md section 6)

- Confirmation of the Maharashtra location seed, local occasion names and the final category and service list.
- Real creators and portfolio images (production launches only with real approved creators); who moderates and verifies; who handles privacy requests.
- Lawyer review (DPDP Act, terms, creator image-rights declarations).
- Logo descriptor with "Beauty", the FS mark and the favicon: still to confirm with the owner.
