# FRAMESETU build blueprint (Step 2) — part 1: the plan in plain English

> **Updated 2026-12-24: the enquiry design in this document is replaced.** FRAMESETU is an enquiry-based marketplace: an enquiry goes to one creator, who contacts the customer directly; the admin tracks every enquiry to a confirmed, customer-verified booking. Wherever this document describes the older model (shortlist up to three and send one enquiry to all, creator accept/decline/quote, 72-hour expiry, "My enquiries" after OTP, contact details unlocking on accept, passes M4a, M4b and the enquiry parts of M5a), **`docs/ARCHITECTURE-ENQUIRY-TRACKING.md` is the design that applies.** The decisions behind it are in `docs/ENQUIRY-TRACKING-DECISIONS.md`. The rest of this document (stack, design, home, browse, creator sign-up, portfolio, launch) is unchanged.

Status: **approved and being built (M1a to M2a done). The enquiry parts are re-planned as passes E1 to E8 and are not built yet.**
Date: 2026-12-20. Written by the build agent from `prompts/07-master-prompt-v7-platform.md` (section 11, rules of engagement), `BRIEF.md`, the logo kit and the design preview.
Part 2, [`BLUEPRINT-TECHNICAL.md`](BLUEPRINT-TECHNICAL.md), holds the data model, design tokens, wireframes for every flow, and the motion and performance plan. This part has everything you need to approve.

---

## 0. In one page

**What we are building.** A creator discovery platform: visitors browse real work by style, save up to three creators to compare, and send an enquiry to the creator they choose, who then contacts them directly. The platform records, assigns and tracks every enquiry, lets the customer verify real bookings, and gives the admin monthly business reports. Creators sign up themselves; nothing is public until an admin approves it. Launch region: Raigad and nearby, Maharashtra.

**How.** One website built with Next.js and TypeScript, hosted on Vercel with servers in Mumbai. One Supabase project (Mumbai) holds the database, sign-in and photos. Everything in the approved homepage preview and the Our Story page (Layout A) is rebuilt properly from that design, in both Light Editorial and Dark Studio.

**In what order.** The prompt has five milestones. Each one is too big for one careful pass, so I propose to split every one in two: **ten smaller passes**, M1a to M5b (section 9). After each pass I run lint, typecheck, tests and the build, and give you exact steps to check on a phone and on a laptop.

**What it costs (to the best I could check).** Nothing until the client sees staging. Then about USD 20 a month (Vercel Pro). At launch about USD 45 a month (Vercel Pro plus Supabase Pro), plus the domain and the SMS provider you will approve later. Details and sources in section 2.4.

**What you decided today** (recorded in `BRIEF.md` section 8): free plans for the demo and a small paid plan at launch with Mumbai servers; no fixed date, planning for about 50 creators and 10,000 visitors a month; videos as links first; one or two admins on phone and laptop; no third-party trackers; homepage preview approved as it is, homepage words are draft.

---

## 1. Please approve these (say "approve all" to take my recommendations)

| # | Decision | My recommendation | The other option |
|---|---|---|---|
| 1 | **Stack** | **A.** Next.js 16 + TypeScript + Tailwind 4 on Vercel; Supabase (Mumbai) for database, sign-in, photo storage | **B.** Vercel + Neon database + Cloudflare R2 storage + our own sign-in code. More control, more parts to build and secure. |
| 2 | **Web addresses** | English has no prefix (`/about`); Marathi and Hindi later as `/mr/about`, `/hi/about`. Cleaner links today, no change later. | Always prefix (`/en/about`). |
| 3 | **Milestones** | Ten passes (M1a, M1b, M2a, M2b, M3a, M3b, M4a, M4b, M5a, M5b). **Changed 2026-12-24:** M4a, M4b and the enquiry parts of M5a are replaced by passes E1 to E8 (section 9) | The five in the prompt |
| 4 | **Hero: first card on each page load** (section 5) | Random on every load, as you asked. I will test a trick that keeps it fast (a small spike at the start of M2a). If it fails, fall back to option 2 | Same first card for everyone for one hour; every swipe after that is still random |
| 5 | **Theme on first visit** | Always start in Light Editorial; remember the visitor's choice | Follow the phone's light/dark setting on the first visit |
| 6 | **Our Story improvements** (section 4.3) | (a) Opening band height follows the screen height. (b) Keep the approved stacked founder cards on phones | (a) keep the fixed height. (b) compact founder cards on phones |
| 7 | **"Read story"** (section 4.5) | Its own page, `/about/[slug]`, only for a founder who has a written story | A side drawer (bottom sheet on phones) |
| 8 | **Motion code** | Lenis on desktop only, plus plain CSS and the browser's own animation tools. No GSAP in the first build. | Add GSAP as well (it is free for business use now, but adds weight) |
| 9 | **Paid plans** | Vercel Pro when the client first sees staging (M2b); Supabase stays on Free for staging and goes to Pro at launch. You create the accounts; I never sign up or enter passwords. | Everything paid from the start |
| 10 | **Extra code libraries** (section 2.3) | The short list there, none of it large except `sharp` (image processing). `next-intl` was dropped in M1a (see BRIEF.md 8.4) | Tell me which to drop |

---

## 2. Stack, hosting and folders

### 2.1 Recommended stack (option A)

| Layer | Choice | Why |
|---|---|---|
| Web app | Next.js 16 (App Router), React 19, TypeScript strict | Pages are built on the server, so search engines and phones get full HTML. One codebase for public site, creator area and admin. |
| Styling | Tailwind CSS 4 with CSS variables for the two themes | The tokens in part 2 become variables; switching theme changes variables, not components. |
| Database | Postgres on Supabase, Mumbai region, with row-level security | Matches the prompt. Rules about who can see which row live in the database, not only in app code. |
| Sign-in | Supabase Auth: phone OTP and email, for **creators and admins only** (customers have no account since 2026-12-24). SMS goes out through Supabase's "Send SMS hook" to a provider **you** choose later | Any Indian SMS provider can be plugged in without changing the app. Until then: a local dev inbox, and email codes as the fallback the prompt allows. |
| Photos | Supabase Storage. Uploads go straight from the phone to a private folder; my code makes the sizes and strips location data; only approved photos reach the public folder | Unapproved photos can never be reached by guessing a link. No per-image fee from an image service. |
| Videos | Links only (YouTube, Vimeo, Instagram), shown with a click-to-play cover, no tracking until played | Your decision today. Upload and video processing are a later, paid step. |
| Search | Postgres full-text and fuzzy matching behind our own `SearchProvider` interface | Enough for hundreds of creators; replaceable later. |
| Background jobs | A small `jobs` table plus Vercel Cron calling a protected route every few minutes | Creator reminders, customer follow-ups at 2, 7 and 15 days, verification reminders, admin alerts, the message outbox, retention, photo processing retries (updated 2026-12-24; see `ARCHITECTURE-ENQUIRY-TRACKING.md` section 7.7). No extra vendor. (As far as I know, cron every few minutes needs Vercel Pro and the free plan runs only daily; I did not check this today, so I will confirm it at setup.) |
| Email | Resend (free: 3,000 emails a month, 100 a day) behind a `Mailer` interface; local dev uses a fake inbox | Needs the real domain to send properly (placeholder until the client gives it). |
| Bot protection | Cloudflare Turnstile (free tier, to confirm at sign-up), plus a hidden honeypot field and rate limits kept in the database | Prompt section 7. Turnstile loads one script from Cloudflare; the cookie and privacy pages will say so. |
| Fonts | Cormorant Garamond and Montserrat, self-hosted through `next/font` | Type B, as you chose. Devanagari fonts when Marathi and Hindi go live. |
| Tests | Vitest (logic), Playwright (flows and phone sizes), axe (accessibility), Lighthouse CI (speed budget), database tests with pgTAP | Prompt section 10. |

**Why not a bigger "all in one" tool or an ORM?** I will keep the database schema as plain SQL files (migrations) and use generated TypeScript types. An ORM sits awkwardly with row-level security. Fewer parts means less to learn for whoever maintains it.

### 2.2 The other option (B), and why I do not recommend it

Neon (database) + Cloudflare R2 (files) + own sign-in code gives more control and pay-per-use pricing. But you would pay for it in build time: sign-in, sessions, row-level rules and file permissions would all be written and tested by us. For a first launch with one builder, A is cleaner and safer. B stays possible later because the database is plain Postgres and the app talks to it through small interfaces.

### 2.3 Libraries I plan to add (prompt rule 7: ask before large ones)

| Library | For | Size or note |
|---|---|---|
| `next`, `react`, `typescript`, `tailwindcss` | core | — |
| `@supabase/supabase-js`, `@supabase/ssr` | database, sign-in, files | standard |
| `zod` | one set of rules for forms, used in browser and server | small |
| ~~`next-intl`~~ | ~~translations and locale URLs~~ | **dropped in M1a:** Next.js 16.5's built-in locale support (`next/root-params`) and a small helper in `src/i18n` do the job with no extra library and work with the new caching model |
| `react-hook-form` | the enquiry and onboarding forms | small |
| `@radix-ui/*` (only dialog, popover, tabs, checkbox, radio) | accessible sheets, menus and focus traps | small each; I build the look myself |
| `lenis` | smooth scroll on desktop only, loaded late | tiny |
| `sharp` | makes AVIF/WebP sizes, blur previews, strips GPS data | **notable** — a native program, server-side only |
| `libphonenumber-js` (small data set) | checks and formats phone numbers on the server | small |
| `standardwebhooks` (the npm name has no hyphen) | checks that the SMS hook call really came from Supabase | tiny |
| Dev only: `vitest`, `@testing-library/react`, `@playwright/test`, `@axe-core/playwright`, `@lhci/cli`, `eslint`, `prettier`, `supabase` (CLI), `tsx` | tests, checks, local database | not shipped to visitors |

Email templates are plain TypeScript (no template library). No UI kit, no animation library at first, no analytics library, no error-tracking service (Sentry is optional later; I will ask).

### 2.4 Environments and cost (checked against the vendors' public pages on 2026-12-20; re-check at sign-up)

| Environment | Where | Cost |
|---|---|---|
| Local (my machine, and yours) | Next.js on your computer; Supabase in Docker (already installed here); a fake email inbox | free |
| Staging (the client demo link) | Vercel project + Supabase **Free** project (Mumbai); every page `noindex`, plus a demo password | Vercel: see below; Supabase Free: free |
| Production | Vercel Pro + Supabase Pro (Mumbai) | see below |

- **Vercel.** The free (Hobby) plan is for personal, non-commercial use only. A client demo of a business site is a grey area, so I suggest paying for Pro from the first client demo. Pro lists at USD 20 a month per paid seat, one seat included. Functions can run in Mumbai (region `bom1`); the free plan allows one region, Pro five.
- **Supabase.** The Free plan pauses a project after a week with no activity (visiting the dashboard wakes it; I will remind you before client demos). Pro starts at USD 25 a month, plus compute above a USD 10 monthly credit; paid projects do not pause. The Mumbai region is `ap-south-1`.
- **Rough total.** About USD 20 a month from the first client demo, about USD 45 a month at launch, plus tax, the domain, and SMS.
- **SMS in India.** You need a business registered on the telecom "DLT" system, with registered sender names and message templates, before OTP texts can be delivered. Providers' pages disagree on fees, so I have no reliable figure. This needs a legal entity, which is still a placeholder. Until then, sign-in codes go by email (the fallback in prompt section 5.2), with the number marked "not verified".
- Not checked: SMS prices, Turnstile terms, the exact patch versions of Next.js and Tailwind (I will use the newest stable ones at M1a and tell you).

### 2.5 Folders

The planning folders stay exactly where they are. The app goes in a new `web/` folder, the database files in `supabase/`.

```
FrameSetu/
├─ BRIEF.md  README.md  CLAUDE.md  AGENTS.md  PLACEHOLDERS.md   (PLACEHOLDERS.md is created in M1a)
├─ docs/                  this blueprint, short decision notes
├─ prompts/ inputs/ drafts/ design/ assets/    (untouched)
├─ supabase/
│  ├─ config.jsonc        (Supabase CLI 3.x reads config.jsonc; the blueprint first said config.toml)
│  ├─ migrations/         plain SQL, numbered; includes the security rules (RLS)
│  ├─ seed/               taxonomy (real) and demo creators (flagged, never in production)
│  └─ tests/              database tests (pgTAP)
└─ web/
   ├─ public/brand/       logo files copied from assets/brand/logo (never redrawn)
   ├─ content/            typed content files: about/, legal/, trust/ (all copy lives here, not in components)
   ├─ messages/           en.json now; mr.json, hi.json later
   ├─ tests/              unit/, e2e/, a11y/, fixtures/
   └─ src/
      ├─ app/
      │  ├─ [locale]/(site)/      public pages
      │  ├─ [locale]/(creator)/creator/...
      │  ├─ [locale]/(admin)/admin/...
      │  └─ api/                   cron, SMS hook, upload callbacks, suggest
      ├─ components/  ui/ brand/ layout/ discovery/ creator/ enquiry/ about/ admin/
      ├─ config/      site.ts (all placeholders in one file), flags.ts, nav.ts
      ├─ lib/         supabase/ auth/ otp/ search/ images/ enquiry/ mail/ i18n/ seo/ rate-limit/ money/
      └─ styles/      tokens.css  globals.css
```

One command, `pnpm check`, runs lint, typecheck, tests and the build. I run it before saying anything works.

---

## 3. URL map

English has no prefix (decision 2). Every page below can be reached from a link that exists; a test fails the build if the header, footer or menu links to a page that does not exist yet.

| Address | What | Indexed by Google | Pass |
|---|---|---|---|
| `/` | Home | yes | M2a |
| `/about` | Our Story | yes | M2a |
| `/about/[slug]` | A founder's written story. Exists only when that founder has one | yes | later, when stories arrive |
| `/discover` | Visual feed; filters in the address bar | the unfiltered page yes; filter combinations no | M2b |
| `/search?q=` | Search results | no | M2b |
| `/c/[category]`, `/c/[category]/[service]` | Category and service pages | yes, if the category has enough creators | M2b |
| `/styles/[style]` | A style and its creators | yes, same rule | M2b |
| `/locations/[area]` | A town or area | yes, same rule | M2b |
| `/creators/[area]/[slug]` | Creator profile (the slug decides the page; a wrong area redirects to the right one) | yes, if approved and not demo | M2b |
| `/compare?c=a,b,c` | Compare up to 3 creators (a browsing aid; the address can be shared) | no | E2 |
| `/enquiry/new` | Enquiry form for the chosen creator (opens as a sheet inside the page; the address also works on its own). No account; the mobile code check is a switch, off at launch | no | E2 |
| `/enquiry/[publicId]` | The customer's private status page (opened through a secret link; plain-word progress only) | no | E2 |
| `/confirm/[token]`, `/followup/[token]` | The customer answers a booking confirmation, a follow-up or the after-event check from a private link | no | E5 |
| `/sign-in` | OTP sign-in for creators and admins (customers have no account) | no | M1b |
| `/join` | "Join as a Creator" page and sign-up | yes | M3a |
| `/creator/...` | Dashboard, onboarding, profile, services, packages, albums, availability, enquiries (queues, detail, status, notes, quotations, booking details), my numbers, settings | no | M3a to M3b, E3 |
| `/admin/...` | Queue and alerts, all enquiries, assignment, disputes, approvals, verification, moderation, creator performance, reports and exports, taxonomy, locations, users, settings, audit log, deletion requests | no | M3b, E4, E6, M5a |
| `/terms` `/privacy` `/cookies` `/trust` `/report` `/contact` `/faq` | Legal and trust pages (drafts, flagged for a lawyer) | yes (except `/report`) | M5b |
| `/sitemap.xml` `/robots.txt` | Search engine files | — | M2b |

The header's "Inspiration, Categories, Styles, Locations, Trust" are links to sections of the home page, as in the preview. "Our Story" goes to `/about`. "Join as a Creator" appears when `/join` exists (M3a).

---

## 4. The Our Story page (prompt section 6A)

I build **Layout A**. Layout B is not built unless you ask. The words are exactly those in Appendix A of the prompt, with only the three changes you approved (FRAMESETU in capitals, surnames capitalised, second role on two lines). Nothing is added.

### 4.1 Layout A on a phone (375 to 430 px)

```
+------------------------------+
| FRAMESETU             (o)  =  |   header 60px
+==============================+
|                              |   opening band (midnight, or the photo
|  OUR STORY                   |   when it exists) with a CSS scrim.
|  Bringing Stories            |   The text is light (#F1F4FA, 16.9:1).
|  Together.                   |   Small corner brackets, 40px.
|  A SIMPLE IDEA. THREE        |
|  FRIENDS. ONE VISION.        |
+==============================+
| FRAMESETU started with a     |   first paragraph as a large serif lead;
| simple observation: ...      |   the other two paragraphs below it
+------------------------------+   (second surface)
| THE BEGINNING - HOW ...      |
| It Started With An Idea.     |
| +--------------------------+ |
| |   candid photo (3:2)     | |
| +--------------------------+ |
| four paragraphs              |
+------------------------------+
| OUR VISION                   |
| More Than Just A Platform.   |
| two paragraphs               |
| ---------------------------- |
| N° 01  Discover              |   three points, stacked
| N° 02  Connect               |
| N° 03  Create Memories       |
+------------------------------+   (second surface)
| MEET THE FOUNDERS            |
| The People Behind FRAMESETU. |
| Three friends. Different ... |
| +--------------------------+ |
| |   portrait 4:5   (VM)    | |   one card per founder, stacked so
| | N° 01  Vijay More        | |   every introduction is visible
| | FOUNDER & CEO            | |
| | intro                    | |
| | [links row]  [Read story]| |   only if they exist
| +--------------------------+ |
| (cards 2 and 3 the same)     |
| [group photo 3:2]            |
| Three Different Strengths.   |
| One Shared Vision.           |
+------------------------------+
| What We Believe              |   three statements, text only
| People First  ...            |
| Creativity Matters  ...      |
| Built Together  ...          |
+------------------------------+
| footer                       |
+------------------------------+
```

### 4.2 Layout A on a wide screen (768, 1024, 1280, 1440, 1920 and up)

Re-composed on the 12-column grid, not stretched. Content stays inside a 1240 px column; the opening band runs edge to edge.

| Section | Wide layout |
|---|---|
| Our Story | Full-width band (height rule in 4.3). Text on columns 1 to 6, bottom-left, over the scrim. Below it: the lead paragraph on columns 1 to 5, the other two paragraphs on columns 7 to 12. |
| The Beginning | Second surface. Candid photo 3:2 on columns 1 to 7; headline and four paragraphs on columns 8 to 12. |
| Our Vision | Headline on columns 1 to 6, two paragraphs on columns 7 to 12; below, three points in three columns under hairlines. |
| Meet The Founders | Headline and the one-line intro; three founder cards in a row (4 columns each); below them the group photo on columns 1 to 7 and the closing line on columns 8 to 12. |
| What We Believe | Headline; three hairline-separated columns, text only. |

Cards are sharp-edged (3px), with a hairline border and the "N° 01" label. The viewfinder brackets appear only on the opening band corners and on a founder photo frame when hovered or focused. Motion: one gentle fade-and-rise per block; the brackets may draw in once on the band; nothing else moves. No parallax, no video, no autoplay. Everything is visible without JavaScript and with reduced motion.

### 4.3 What I would improve in Layout A (two items, each with two options)

1. **Opening band height.** The preview fixes it at 640 px (600 px on phones). On a short screen (a phone turned sideways, or a small laptop) the band is taller than the screen and the first paragraph is hidden.
   - **Option 1 (recommended):** height follows the screen: between 520 px and 760 px, about 78% of the screen height.
   - Option 2: keep the fixed height.
2. **Founder cards on phones.** Three full-width stacked cards make this the longest part of the page (by my arithmetic about 1,900 px; not measured).
   - **Option 1 (recommended): keep the approved stack.** It shows each portrait large and leaves room for links and "Read story". I would not change an approved design before the real photographs exist.
   - Option 2: compact cards, the portrait on the left and the text on the right, about 750 px in total. Shorter, but the introductions become narrow columns and the long role line "PHOTOGRAPHY & CREATOR PARTNERSHIPS" wraps to three lines. Ready if the page feels too long once real photos are in.

A note you may not have noticed: the small line "A SIMPLE IDEA. THREE FRIENDS. ONE VISION." and the section labels are shown in capitals by styling only. The content file keeps the client's capitalisation.

### 4.4 Content model

As in prompt 6A.5, with these small additions:

- **Italic emphasis** (the last word in the headline, as on the homepage) is marked in the content file with asterisks, for example `Bringing Stories *Together.*`. A test removes the marks and compares the text with Appendix A, so the client's words cannot drift.
- **Images** have a generated list of sizes (AVIF and WebP), a blur preview and a focal point, made by one command (`pnpm images:build`) from the original photograph. Only the finished sizes are committed to the repository; you keep the originals and the consent messages.
- **Slot list** (`content/about/slots.ts`) drives `PLACEHOLDERS.md` and a build step that prints every About slot still on a placeholder.
- Files: `content/about/schema.ts` (Zod rules), `content/about/en.ts` (the words), `content/about/founders.en.ts` (the three records, each `approved: true`), `content/about/index.ts` (picks the language; falls back to English and marks the text `lang="en"` when a translation is missing).
- **Tests:** (1) the content passes the schema; (2) the seeded words equal Appendix A with only the three approved changes (the test reads `inputs/item-07-about-and-founders.md` itself, so it needs the whole repository); (3) the page renders from fixtures with 1 to 4 founders, long names and roles, a missing photograph, and with and without a story; (4) one `h1` and no skipped heading levels; (5) a founder with `approved: false` is absent in production and labelled "Unconfirmed" in development and staging; (6) no About words are written inside components; (7) the scrim passes a worst-case test with a pure-white and a pure-black photograph on a 375 px phone and at 1920 px.

### 4.5 "Read story" (added later, without redesign)

Founders are data. When a founder gets a written story, the card shows a "Read story" link; when not, there is no button, no disabled state, no "coming soon" text.

| | (a) Its own page `/about/[slug]` — **recommended** | (b) A drawer |
|---|---|---|
| Google can index it; it can be shared | yes | no |
| Works without JavaScript | yes | needs JavaScript and a focus trap |
| Extra work | one page, its metadata and Person data | a sheet component and its tests |
| Feels like | a short profile page with a link back | stays on the page |

Page (a) shows the portrait, name, role, then the story paragraphs, and previous/next founder links. It is generated only for founders who have a story (anyone else gets a 404 and is not in the sitemap).

### 4.6 While the photographs are missing

Every photograph is a placeholder today. In development and staging each one carries a small "Placeholder photo" label. In production nothing says "placeholder", and nothing pretends to be a photograph.

| Slot | Development and staging | Production until the real photo exists |
|---|---|---|
| Opening background | midnight gradient with brackets, label in the corner | the same plain midnight band, no label |
| Candid photo | neutral frame with brackets and label | **left out.** The Beginning becomes one readable text column |
| Three portraits | tile in the second-surface colour with the initials VM, BT, NS in the headline font, label | the same initials tile, no label (the name is in the heading, so the tile is decorative) |
| Group photo | neutral frame with brackets and label | **left out.** The closing line is centred under the cards |

No stock photographs, no AI faces, no silhouettes. A photograph with no people may stand in for the background during design review only, and it is recorded in `PLACEHOLDERS.md` with source and licence.

---

## 5. Hero: two concepts

### Concept A: the style deck — **recommended**
This is the approved preview: a stack of large rounded style cards that fans out, shuffles, and flings away when swiped either way.

- **Phone:** headline and search first; then the deck full width (about 5:6), the next two cards peeking at the sides and bottom; Previous, Next style and the tick row under it. The search suggestions always open above the deck.
- **Wide screen:** two columns. Headline, search and popular chips on the left; the deck (4:5) on the right with the fan visible; controls under it. A flung card leaves the deck and fades out rather than being cut off.
- **Built with:** real pointer events, throttled to animation frames; a labelled carousel for screen readers with a live status line; only the top card can be focused; arrow keys; buttons as an alternative to dragging; reduced motion turns the fling into a quick fade.
- **First card and speed.** To be fast, the page's HTML should already contain the first card's image. But you want a random first card on every load. My plan: the server picks one of a few pre-built home pages at random for each visit, so each is still cached and fast. I have **not tested this on Vercel yet**, so M2a starts with a small test. If it does not behave, fall back to: the same first card for an hour, and every swipe after that random (decision 4).

### Concept B: the contact sheet — alternative
A calm grid of six framed tiles, like a photographer's contact sheet. Each tile "develops" from blurred to sharp when it scrolls into view; tapping one sets that style in the search box. Phone: two columns, three rows. Wide: one strip of five or six tiles across the page.

| | A: deck | B: contact sheet |
|---|---|---|
| Matches what you approved | yes | no |
| "Wow" | high; physical, playful | medium; calm and editorial |
| Phone effort and speed | more code, tested for speed | simpler, lighter |
| Risk | a feel I cannot test without a real finger | looks like a normal grid |

**Recommendation: A**, with a calm fallback for people who prefer reduced motion or are on a slow connection: the top card alone, still tappable, with the Next style button.

---

## 6. Patterns taken from the two reference sites (prompt section 8A)

Only how things work, never how they look. Findings are from `BRIEF.md` section 5; I have not visited the two sites again in this session.

Adopted:
1. Filters live in the address bar, so a search can be shared.
2. Profiles show work as albums (shoot name, place, occasion) with a "Report" control on every image.
3. A "from" price and a clear "Enquire" action.
4. Services with duration, deliverables, travel fee and price (where the creator provides them).
5. Weekly availability plus blocked dates.
6. Each feed tile leads to exactly one creator.
7. A verified badge only after a check; reviews (later) only after a completed, customer-verified booking.
8. Customer, creator and admin areas kept out of search engines.
9. Honest empty states, never "0.0 (0)" or an empty gallery.

Also built, from your own exception: the grid of place tiles and the swipeable card deck, in FRAMESETU's own look. Nothing visual or written resembles the reference sites: our section names and order, fonts (Cormorant Garamond and Montserrat, not Bricolage Grotesque or Plus Jakarta Sans), colours, tiles, hero and copy are all from our preview. Compare and multi-creator enquiry are custom work.

---

## 7. Things I found while reading (gaps and how I will handle them)

1. ~~Customers have no email in the enquiry fields~~ **Superseded 2026-12-24.** Customers have no account; email is optional, and confirmations and follow-ups use the website page, email and admin-assisted WhatsApp at launch (`docs/ARCHITECTURE-ENQUIRY-TRACKING.md` section 7).
2. ~~WhatsApp "tap-to-open"~~ **Superseded 2026-12-24.** WhatsApp Business API and SMS paperwork starts now (`docs/MESSAGING-PAPERWORK-CHECKLIST.md`); until then an admin sends the prepared WhatsApp message from their own phone ("manual WhatsApp").
3. **The preview's form fields use the faint hairline border** (1.4:1 against the page). Fine for decoration, but a form field's edge needs 3:1. The build uses a stronger field border (4.1:1 on light, 5.6:1 on dark). All text colours checked: the lowest is 5.0:1.
4. **Fallback sign-in by email** (creators and admins): the number is then unverified. Customers no longer sign in, so this only concerns creators.
5. **The budget filter** can only match creators who published a starting price; the filter will say so. Budget bands are editable and start as flagged drafts for the client to confirm.
6. **Taxonomy**: 25 services after clean-up (8 photography, 6 films, 7 beauty and makeup, 4 salon and beauty). Hairstyling and Hair Styling become one service. Professional Makeup Artists and Beauty Parlours are creator types, not services. Home Beauty Services is a delivery mode. HD and Airbrush stay as services and as styles. The client confirms this list.
7. **One person can be both** a customer and a creator (a creator can still enquire as a customer, since customers have no account). A creator cannot send an enquiry to their own profile; the intake checks the phone number against creators' own numbers.
8. **Names in the code**: the preview names its variables `--gold` and `--goldtext`. The build calls them `--accent` and `--accent-text`.
9. **The logo descriptor** with "Beauty" is used on the full lockup, as the prompt says. The version without Beauty stays in the kit if you change your mind.

---

## 8. Risks (biggest first)

| # | Risk | What I do about it |
|---|---|---|
| 1 | **An empty-looking site at launch.** Few real creators, thin feed. | Categories and places with fewer than 3 approved creators stay hidden. A launch checklist: enough creators, each with at least 8 portfolio items. Demo data can never reach production. |
| 2 | **Real photographs and consent do not arrive** (Our Story and creators' work). | Placeholder rules in 4.6; `PLACEHOLDERS.md` lists every open slot; production builds print them. |
| 3 | **SMS sign-in codes are blocked** by the telecom rules and need a legal entity that does not exist yet. | Provider-neutral design; email-code fallback; you approve any paid provider first. |
| 4 | **Stolen portfolios and fake creators.** | The Listed to Verified ladder, reverse-image checks by an admin, a rights declaration, report and takedown, upload limits. |
| 5 | **Privacy law (India's DPDP Act), ID documents, consent text.** | Collect the minimum; Aadhaar numbers never stored; ID files in a private store, deleted after the check; consent version and recipients recorded; a lawyer reviews before launch. |
| 6 | **Too much admin work for 1 or 2 people.** | Admin pages built for phones; one queue for everything pending; target 2 working days; limits on sign-ups and uploads. |
| 7 | **Slow pages on mid-range Android phones** (image-heavy, a swipe deck). | Pre-sized AVIF/WebP images, blur previews, a small JavaScript budget checked on every build (part 2, section 4). |
| 8 | **Passes that run too big.** M2, M3, M4 and M5 are large. | Ten passes. If one still overruns I stop and tell you. |
| 9 | **Free-plan limits** (Supabase pauses after a week idle; Vercel's free plan is non-commercial). | Decision 9; I remind you before demos. |
| 10 | **I cannot test a real finger on a real phone.** The deck's feel is the biggest example. | After each pass you get a short phone checklist, and I add what you report. |
| 11 | **Marathi and Hindi later.** Fonts, longer words, creators writing in several languages. | Translations and the locale URL scheme from day one; creator-written text is stored with its language. |
| 12 | **Third-party scripts** (Turnstile, YouTube, Instagram links) and privacy. | Videos load only after a click; Instagram is a link, not an embed; the cookie and privacy pages name each one. |
| 13 | **The client's About copy is photography-only; the platform has four categories.** | Already decided: keep as written. Revisit when real photographs arrive. |

---

## 9. Milestone plan: M1a to M3b, then E1 to E8, then launch

Sizes are relative (S, M, L). I give no calendar dates because there is no fixed date.

| Pass | Name | Size | What it contains | How you can check it |
|---|---|---|---|---|
| **M1a** | Foundations | M | `web/` app; both themes from the tokens with no flash on load; fonts; logo, favicons, manifest and social-share image wired in; header, footer, phone menu, tab bar (links only to pages that exist); translations and money formatting scaffold; `site.ts` with every placeholder; `PLACEHOLDERS.md`; `.env.example`; `pnpm check`; a developer-only style guide page; Playwright and axe smoke tests | Open it on your computer; flip the theme; resize to a phone; look at the style guide |
| **M1b** | Data and sign-in | L | Local Supabase; the full database schema with security rules and tests; real taxonomy seed; flagged demo creators (3 per category, dev and staging only); sign-in by OTP (local dev inbox, email fallback, SMS hook ready); roles; audit log; rate limits; settings table | Sign in on your computer as a demo customer, creator and admin; see the rules block what they should block |
| **M2a** | Home and Our Story | L | The whole home page from the preview (deck, feed, categories, styles, creators, places, how it works, trust, join band), with the shortlist tray; the Our Story page with content files and tests; header and footer links live | Compare with the preview on phone and desktop in both themes; read Our Story against the client's text |
| **M2b** | Search and browse | L | Smart search and typeahead; filters and sorting in the address; category, service, style and place pages; the visual feed; public creator profiles with SEO; sitemap and robots; the photo pipeline; **first staging link for the client** | Search "bridal makeup Alibag"; open a profile from a photo; share a filtered link |
| **M3a** | Creator sign-up | L | `/join`; OTP sign-up and email check; onboarding wizard; profile, services, packages, service areas and availability editors; rights declaration; submit for approval | Sign up as a creator on your phone and finish the wizard |
| **M3b** | Portfolio and moderation | L | Albums; photo upload and processing; before/after pairs; video links; the moderation queue; approvals refresh the public pages | Upload from your phone; approve it as admin; see it appear publicly |
| ~~M4a~~ | ~~Shortlist, compare, send~~ | | **Replaced 2026-12-24** by E1 (database), E2 (customer intake) and E5 (messaging). The browser shortlist and the compare page stay as browsing aids (E2) | |
| ~~M4b~~ | ~~Inbox and tracking~~ | | **Replaced** by E3 (creator workspace) and E5 (verification and follow-ups) | |
| **M5a** | Admin and trust | L | Approvals, verification workflow, moderation, taxonomy and places, users, settings, audit log view. **The enquiry operations screens (queue, assignment, alerts, performance, reports) moved to E4 and E6**; both share one admin shell | Approve and verify a demo creator from your phone |
| **E1** | Enquiry core (database only) | L | Tables, guarded functions, status rules, append-only history, access views, settings, reason codes, extended permission and rule tests. No screens | Run the database tests; read the new schema |
| **E2** | Customer intake | M | Enquire entry; adaptive form; server-side intake with spam protection, rate limits, duplicate rule, consent; the code switch (built, off); confirmation and private status page; compare page | Send an enquiry as a visitor on your phone |
| **E3** | Creator workspace | L | Queues, detail, contact reveal with logging, status panel with required details, notes, quotations, booking details, reminders by email, my numbers | Work an enquiry through every status as a demo creator |
| **E4** | Admin operations | L | Queue with claim, all enquiries, timeline, assign and reassign, held enquiries, alerts and alert emails, creator performance | Assign, reassign and resolve alerts as admin |
| **E5** | Messaging and verification | L | Outbox, scheduler, email, manual WhatsApp, templates, booking confirmation, disputes, manual verification, follow-ups at 2, 7 and 15 days, after-event check, opt-in | Confirm, deny and ignore a confirmation; see the follow-ups |
| **E6** | Reports, export and retention | M | Report views and dashboard with filters, CSV and Excel exports, anonymisation job, deletion requests | Read a monthly report; export it |
| **E7** | Hardening and launch gate | M | Security review and attack tests, load check, backups and a restore test, notices with the lawyer, accessibility and speed. Merges with M5b | Run the checklist |
| **E8** | WhatsApp and SMS adapters | S to M each | One adapter per channel when its paperwork is approved; the code check can then be switched on if wanted | A real message arrives |
| **M5b** | Launch | M | Legal and trust pages (flagged drafts for the lawyer), FAQ, contact, cookie notice; SEO, accessibility and speed pass; backups; demo purge; production checklist and go-live gate | Run the checklist; real-phone speed test |

**Links that lead to a later pass are switched on by flags.** The "Join as a Creator" band, header button and footer link are built in M2a but stay hidden until M3a builds `/join`. The profile's "Enquire" button and the tray's "Compare" and "Enquire" buttons stay hidden until E2 (the feature switch is `enquiries`). So the client's first staging link (after M2b) shows profiles and browsing, but not those buttons. A test fails the build if any visible link points to a missing page.

Each pass ends with: what changed, the exact commands and steps to try it, a phone and desktop checklist, screenshots at the main sizes, and known issues. M1a and M1b need no accounts. The first account is needed at the end of M2b.

---

## 10. What happens after you approve

1. (Already done) `CLAUDE.md` and `AGENTS.md` now each hold the line "Read BRIEF.md before every task."
2. Nothing is built until you approve. Then I start **M1a** and tell you the exact Next.js and Tailwind versions I installed and anything that differs from this plan.
3. One small housekeeping change goes in with M1a: `.gitignore` currently ignores every `.env.*` file, which would also hide `.env.example`, so I add an exception for that one file.
4. Nothing is committed, pushed or published unless you ask.

## Sources used for the cost and platform facts (read 2026-12-20)

- Supabase: [pricing](https://supabase.com/docs/pricing), [free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [regions](https://supabase.com/docs/guides/platform/regions), [Send SMS hook](https://supabase.com/docs/guides/auth/auth-hooks/send-sms-hook), [storage uploads FAQ](https://supabase.com/docs/guides/storage/uploads/faq)
- Vercel: [Hobby plan](https://vercel.com/docs/plans/hobby), [Pro plan](https://vercel.com/docs/plans/pro-plan), [regions](https://vercel.com/docs/regions)
- Resend: [sending limits](https://resend.com/docs/knowledge-base/resend-sending-limits)
- Next.js 16: [release notes](https://nextjs.org/blog/next-16); Tailwind CSS 4: [announcement](https://tailwindcss.com/blog/tailwindcss-v4)
- GSAP licence: [Webflow's announcement](https://webflow.com/blog/gsap-becomes-free)
- India SMS rules: [Plivo's DLT guide](https://www.plivo.com/docs/sms/concepts/dlt-registration-process) and [AWS's note](https://docs.aws.amazon.com/sms-voice/latest/userguide/registrations-sms-senderid-india-register.html) (provider documents, not the regulator's own text)
