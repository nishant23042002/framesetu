# FRAMESETU build blueprint — part 2: technical reference

Companion to [`BLUEPRINT.md`](BLUEPRINT.md) (read that first; it has the decisions to approve). This part is the reference I build from: data model, access rules, flows, design tokens, wireframes, motion and performance, and the security, accessibility and test plans.
Status: waiting for approval. Date: 2026-12-20. Where the preview (`design/homepage-preview/Main.dc.html`) and this file disagree on a number, the preview's CSS is the source for the visual values and this file lists them so they can be tested.

Contents: 1 Data model · 2 Identity and access rules · 3 Flows and state machines · 4 Search · 5 Photos and uploads · 6 Design tokens · 7 Wireframes · 8 Motion and performance · 9 Security, privacy, accessibility, tests

---

## 1. Data model

Postgres, Mumbai. All ids are UUIDs. Times are `timestamptz`. Money is an integer in minor units (paise) plus a currency code (default `INR`). Text that visitors read in the taxonomy is a `jsonb` object keyed by locale (`{"en": "Wedding", "mr": "…"}`; `en` is required). Text that creators write is plain text plus a `lang` column.

### 1.1 Enums

`app_role`: customer, creator, moderator, verifier, admin (at launch the one or two admins hold all of them) · `creator_type`: individual, studio, salon_parlour · `creator_status`: draft, pending, approved, rejected, suspended · `verification_level`: listed, verified (Top rated is shown later from genuine reviews and is not stored) · `delivery_mode`: studio, on_location, home_visit · `media_kind`: image, video, before_after · `moderation_status`: uploading, processing, pending, approved, rejected, removed · `location_type`: country, state, region, city, area · `recipient_status`: sent, viewed, accepted, declined, quoted, booked, closed, expired · `enquiry_status`: open, chosen, closed, expired · `job_status`: queued, running, done, failed · `report_status`: open, reviewing, actioned, dismissed

### 1.2 Tables

**People and settings**

| Table | Key columns | Notes |
|---|---|---|
| `profiles` | `id` (= auth user id), `phone_e164` (unique, nullable in email-fallback mode), `phone_verified_at`, `email`, `email_verified_at`, `full_name`, `locale` | One account per mobile number. Created by a trigger on sign-up. |
| `user_roles` | `user_id`, `role` | Several roles per person allowed. |
| `app_settings` | `key`, `value jsonb`, `updated_by` | Admin-editable: visibility threshold N (3), OTP required (true), daily enquiry cap, max recipients (3), reminder and expiry hours, `environment` (guards demo data). |
| `audit_log` | `id`, `actor_id`, `action`, `target_type`, `target_id`, `before jsonb`, `after jsonb`, `at`, `ip_hash` | Append-only: update and delete are revoked for every role. Filled by triggers on sensitive tables and by admin actions. |
| `rate_limits` | `bucket` (e.g. `otp:phone:+91…`), `window_start`, `count` | Used by one database function, `check_rate_limit(bucket, max, window)`. |
| `jobs` | `id`, `kind`, `payload jsonb`, `run_at`, `status`, `attempts`, `last_error` | Cron picks due rows; every handler is safe to run twice. |

**Taxonomy (admin-managed, nothing hard-coded)**

| Table | Key columns | Notes |
|---|---|---|
| `categories` | `id`, `parent_id`, `slug`, `name jsonb`, `sort`, `visible` | A tree; four top-level rows at launch. |
| `services` | `id`, `category_id` (primary), `slug`, `name jsonb`, `sort`, `active` | 25 services after clean-up (BLUEPRINT section 7, item 6). |
| `styles` | `id`, `slug`, `name jsonb`, `sort`, `active` | 8 for photography and films, 6 for beauty. |
| `category_styles` | `category_id`, `style_id` | Which styles apply to which category. |
| `occasions` | `id`, `slug`, `name jsonb`, `sort` | Starter list from prompt section 3, for the client to confirm. |
| `locations` | `id`, `parent_id`, `type`, `slug`, `name jsonb`, `visible` | A flexible tree; no assertion about boundaries. |
| `synonyms` | `term`, `entity_type`, `entity_id` | "mehndi" for Mehendi, "sakharpuda" for Engagement, spellings, short names. Feeds search. |
| `budget_bands` | `id`, `category_id`, `min_minor`, `max_minor`, `label jsonb` | Editable; starts as flagged drafts. |

**Creators and their work**

| Table | Key columns | Notes |
|---|---|---|
| `creators` | `id`, `user_id` (unique), `type`, `business_name`, `slug` (unique), `tagline`, `about`, `lang`, `status`, `status_reason`, `verification_level`, `verified_at`, `verified_method`, `verified_until`, `experience_years`, `languages text[]`, `contact_email`, `whatsapp_e164` (private), `whatsapp_consent_at`, `rights_declared_at`, `rights_text_version`, `is_demo`, `approved_at`, `approved_by` | Creators can edit their own profile fields but never `status`, `verification_*`, `is_demo` (a trigger enforces this, and the security rules do too). |
| `creator_categories` | `creator_id`, `category_id` | A salon can be in several categories. |
| `creator_services` | `creator_id`, `service_id`, `from_price_minor` (nullable), `delivery_modes[]` | |
| `packages` | `id`, `creator_id`, `service_id`, `kind` (package or menu_item), `name`, `description`, `price_minor`, `currency`, `duration_minutes`, `inclusions jsonb`, `travel_fee_minor`, `sort`, `active` | Salons use `menu_item` rows for their service menu. |
| `creator_areas` | `creator_id`, `location_id`, `is_primary` | Areas served; the primary one forms the profile address. |
| `availability_weekly` | `creator_id`, `weekday`, `opens`, `closes`, `closed` | Simple, as the prompt says. |
| `availability_blocks` | `creator_id`, `date_from`, `date_to`, `note` | Blocked dates. |
| `albums` | `id`, `creator_id`, `title`, `shoot_date`, `location_id`, `occasion_id`, `service_id`, `style_id`, `cover_item_id`, `sort` | The prompt's "shoot name, place, occasion, style". |
| `portfolio_items` | `id`, `album_id`, `creator_id`, `kind`, `original_path` (private), `variants jsonb`, `width`, `height`, `focal_x`, `focal_y`, `blur_data_url`, `alt_text`, `style_id`, `occasion_id`, `location_id`, `service_id`, `before_path`, `after_path`, `video_provider`, `video_id`, `video_url`, `moderation_status`, `reject_reason`, `content_hash` | Before/after is one row with two images. A video row stores the link, the provider and a cover picture. |
| `reports` | `id`, `target_type` (creator, item), `target_id`, `reason`, `details`, `reporter_contact`, `status`, `due_at`, `handled_by` | Response target 2 working days. |

**Verification**

| Table | Key columns | Notes |
|---|---|---|
| `verification_requests` | `id`, `creator_id`, `status`, `requested_at`, `decided_at`, `decided_by` | |
| `verification_checks` | `id`, `request_id`, `kind` (id, portfolio_ownership, reverse_image, business_presence, reference), `result`, `method`, `checked_by`, `checked_at`, `private_notes`, `evidence_deleted_at` | Method and date are recorded. ID files live in a private bucket and are deleted after the decision; only this record stays. |

**Enquiries**

| Table | Key columns | Notes |
|---|---|---|
| `enquiry_form_definitions` | `id`, `key`, `version`, `category_id` (nullable = base), `fields jsonb`, `active` | A versioned list of fields: type, label, required, options (inline or from the taxonomy), `showIf`. One Zod schema is built from it and used in the browser and on the server. |
| `enquiries` | `id`, `reference` (short public code), `customer_user_id`, `phone_e164`, `phone_verified` (true or false), `first_name`, `full_name`, `email` (optional), `form_definition_id`, `form_version`, `service_id`, `occasion_id`, `event_date`, `event_location_id` or text, `budget_band_id` or `budget_min/max`, `style_id`, `answers jsonb`, `status`, `consent_id`, `created_at` | |
| `enquiry_recipients` | `id`, `enquiry_id`, `creator_id`, `status`, `sent_at`, `viewed_at`, `responded_at`, `remind_12h_at`, `remind_24h_at`, `expires_at`, `contact_unlocked_at` | Unique on (`enquiry_id`, `creator_id`). |
| `quotes` | `id`, `recipient_id`, `amount_minor`, `currency`, `inclusions jsonb`, `message`, `valid_until` (required), `created_at` | |
| `consent_texts` | `kind`, `version`, `text jsonb`, `effective_from` | The exact wording shown, versioned. |
| `consent_records` | `id`, `user_id`, `kind`, `text_version`, `text_hash`, `accepted_at`, `ip_hash` | Kinds: enquiry sharing, creator rights declaration, WhatsApp contact. |
| `consent_recipients` | `consent_id`, `creator_id` | The creators named in the consent. |
| `tracking_tokens` | `enquiry_id`, `token_hash`, `expires_at` | Secure link to an enquiry; only the hash is stored. |
| `notifications` | `id`, `user_id`, `channel` (in_app, email), `template`, `payload`, `status`, `sent_at`, `error` | |

**Changes made while building M1b (2026-12-21), so the schema and this document agree:** `profiles.is_demo` (flagged demo accounts, for the purge); `enquiries.whatsapp_e164` (private until the creator accepts, like phone); `budget_bands.is_draft` (the flagged drafts; hidden from visitors in production); `verification_requests.status` is plain text with a check; two server-only tables, `dev_outbox` (sign-in codes for the developer page, refused in production) and `otp_issues` (when the latest code went out, so a code is refused after 5 minutes); the settings table also carries the OTP and session numbers. `search_index` is not created yet: it arrives with search in M2b. Public views: `public_creators`, `public_creator_categories`, `public_creator_services`, `public_packages`, `public_creator_areas`, `public_availability_weekly`, `public_availability_blocks`, `public_portfolio_items`, `public_albums`, `public_categories` and `public_locations` (the last two apply the "fewer than N creators stays hidden" rule), plus `creator_inbox` for creators. `public_creators` shows demo creators outside production (with `is_demo` so pages can label and noindex them) and hides them in production even if one got in.

**Later (Phase 2), designed now so the schema does not move:** `reviews` (one per completed `enquiry_recipient`, with moderation), `top_rated` as a computed view.

**Simple site counts (no cookies, no personal data):** `daily_counts` (`day`, `metric`, `key`, `count`) for page groups, profile views, searches (normalised text and result count) and enquiry events. The response rate is computed from `enquiry_recipients`.

### 1.3 Indexes and constraints worth naming

Unique: `creators.slug`, `creators.user_id`, `profiles.phone_e164`, (`enquiry_id`, `creator_id`). Check: at most 3 recipients per enquiry (trigger); `valid_until` in the future when a quote is created; `portfolio_items.alt_text` not empty once approved; `is_demo` rows cannot be inserted when `app_settings.environment = 'production'`. Indexes: trigram and full-text on `search_index`; (`creator_id`, `moderation_status`); (`status`, `verification_level`) on creators; (`recipient status`, `expires_at`) for the jobs.

---

## 2. Identity and access rules

### 2.1 Who signs in how

- **Customer:** mobile OTP before an enquiry is sent. No password. The sign-in lasts 30 days on that device (we set the cookie life; Supabase's own session limit setting is a Pro feature to confirm at setup).
- **Creator:** mobile OTP, then email verification (a code sent to the address). Same phone number means the same account.
- **Admin:** the same, plus an email-verified account, a 12-hour session, and a fresh OTP for sensitive actions (verification decision, deleting data, changing settings).
- **OTP rules (all configurable):** 6 digits; valid 5 minutes; 5 wrong tries then a new code is needed; resend after 30 seconds; at most 5 codes an hour per number; bot challenge and IP limits in front. The input accepts paste and the phone's code suggestion (`autocomplete="one-time-code"`), with no puzzle to solve (WCAG 3.3.8).
- **What Supabase decides and what the app decides (found while building M1b):** Supabase makes and checks the code and counts 30 seconds between codes. The app enforces the rest: 5 codes an hour per number (in the hook, so calling Supabase directly cannot get round it), 5 tries per code, 5-minute validity (the local Supabase stack keeps SMS codes for 100 minutes and cannot be told otherwise; on a hosted project the setting is in the dashboard and is to be set to 300 seconds), and the session end (customers 30 days, staff 12 hours, kept in a cookie the proxy checks on every request). One known limit: someone who calls Supabase's verify address directly is only held back by Supabase's own per-address limit, not by the 5-tries rule. A bot challenge (Turnstile, planned for sign-up, codes and enquiries) closes that; it needs an account and comes with M3a and M4a.
- **Sending the code:** Supabase calls our `/api/hooks/send-sms` with a signed request; our code hands it to the `SmsProvider` interface. Implementations: `DevOutbox` (shows the code on a developer-only page; never in production), `EmailCode` (fallback), and the real provider after you approve it.

### 2.2 Who can see what (security rules in the database)

| Data | Visitor (not signed in) | Customer | Creator | Admin |
|---|---|---|---|---|
| Approved, non-demo creators, items, albums, services, packages, areas | read, through public views that omit phone, email, WhatsApp and status fields | same | same, plus full access to their own rows | all |
| Own creator row | — | — | edit allowed fields; cannot touch status, verification, demo flag | all (audited) |
| Unapproved items | no | no | own only; the public copy does not exist until approval | all |
| Enquiries | no | own only (by verified number or tracking link) | only rows addressed to them, through a view that hides full name, phone, WhatsApp and email until `contact_unlocked_at`; they see "sent to N creators", never who else or what they quoted | all |
| Quotes | no | on own enquiries | own quotes | all |
| ID documents and verification notes | no | no | no | verifier and admin only; files through links that expire in 5 minutes |
| Audit log | no | no | no | read only |
| Consent records | no | own | own | read |

Rules for the build: the browser only ever gets the public key; the privileged "service" key stays on the server and is used only for jobs, the SMS hook, photo processing and verification files; pages that show private data are never cached; every admin write also writes `audit_log`. Database tests (pgTAP) prove each cell above: a visitor cannot read `whatsapp_e164`, a creator cannot read a customer's phone before accept, a creator cannot change their own `status`, and so on.

---

## 3. Flows and state machines

### 3.1 Creator status

```
draft --(submit; needs >= 8 items, rights declared, phone and email verified)--> pending
pending --(admin approves)--> approved --(admin)--> suspended --(admin)--> approved
pending --(admin rejects, with reason shown to the creator)--> rejected --(creator edits and resubmits)--> pending
approved: verification_level = listed. Verified is added by the verification workflow (re-checked every 12 months, revocable).
Any edit to an approved profile's text or a new photo goes to the queue; the public page keeps the last approved version until then.
```

### 3.2 One enquiry, end to end

```
Customer                        System                              Creator(s) (up to 3)
 | shortlist 1 to 3, tap Get a quote
 | choose service; adaptive form
 | phone number --> send code --> verify          (limits: daily cap, bot check)
 | review + consent naming the creators --> Send
 |                              store enquiry, consent (text version, time, recipients)
 |                              create one recipient row per creator -----> in-app badge + email
 |                              set expires_at = sent + 72 h
 |                              reminders at 12 h and 24 h if still unanswered -->
 |                                                                      view -> viewed
 |                                                                      accept -> contact unlocked
 |                                                                      or decline
 |                                                                      quote (amount, inclusions, valid until)
 | sees status + quote in My enquiries (email if given)
 | picks one --> others get a courteous "closed" notice; chosen one --> booked/closed by creator
 | no reply in 72 h --> expired; customer told; can resend to others
```

Recipient status: `sent → viewed → accepted | declined → quoted → booked | closed`, and `sent|viewed → expired` after 72 h. Accepting is what unlocks full name, phone and WhatsApp. A quote can be sent only after accepting (the "Accept" and "Accept and quote" buttons are one tap apart). Duplicate rule: same verified number, same creator and same service within 7 days shows a warning with a link to the existing enquiry. Default daily cap: 3 enquiries per number per 24 hours.

### 3.3 Creator onboarding steps

1. Mobile OTP · 2. Type and categories · 3. Profile (business name, tagline, about, photo, languages, experience) · 4. Services and packages · 5. Areas and availability · 6. Portfolio (at least 8 items, grouped in albums with style, occasion and place) · 7. Rights declaration (own work; consent from people shown) and Submit. Each step saves as a draft; the wizard can be left and resumed; the phone layout shows one step per screen with a fixed bottom button.

### 3.4 Verification workflow (admin)

Request (by the creator, after approval) → checklist: (a) government photo ID that is not an Aadhaar number, (b) portfolio ownership: live video call or originals/behind-the-scenes files for 3 randomly picked items, plus a reverse-image search, (c) business presence where it applies, (d) one past-client reference → each check records method, date and checker → decision → ID files deleted → badge text "Identity and work verified" and a re-check date 12 months out.

---

## 4. Search

- **Parsing.** One box. The text is split into words and matched against the dictionary of services, styles, occasions, locations and their synonyms. "bridal makeup Alibag" becomes service = Bridal Makeup, place = Alibag. Leftover words search creator names and tags.
- **Suggestions (typeahead).** `GET /api/suggest?q=` returns groups: Services, Styles, Creators, Locations. Backed by a `search_index` table (one row per entity: label, aliases, a full-text vector, a trigram index). It uses Postgres `unaccent` and `pg_trgm`, so typos like "makup" still match. Short cache (60 s).
- **Results.** A database function ranks creators: hard filters first (category, service, style, occasion, place, verified-only, date), then text rank and similarity, then verification level and profile completeness. No paid placement. Sorts: best match, newest, price (low or high, only creators with a published price), verified first.
- **Availability filter** means "the creator's weekly hours include that weekday and the date is not blocked". The page says "shown by the creator; confirm in your enquiry".
- **Budget filter** matches only creators who published a starting price (the filter says so).
- **Replaceable.** Pages call `SearchProvider.search()` and `.suggest()`; the Postgres version is one implementation.
- **Indexing.** Pages for filter combinations are not indexed. Curated landing pages (category + place) come once there are enough creators.

---

## 5. Photos and uploads

1. The creator picks photos (JPEG, PNG or WebP, up to 12 MB each; phones set to "most compatible" send JPEG; iPhone HEIC support is checked in M3b). The server checks the creator's status and daily upload limit (default 60 a day) and returns a signed upload address.
2. The browser uploads straight to a **private** folder. The signed address is valid for 2 hours (Supabase's documented limit).
3. The browser tells the server "done". The server checks the real file type from its first bytes, size and dimensions; computes a content hash (to spot duplicates and re-uploads of rejected work); **removes location and camera data**; makes AVIF and WebP at 480, 768, 1280 and 1920 px wide (never larger than the original), plus a 16 px blur preview stored as a tiny data string; saves the variants in a private staging folder. Status becomes `pending`. If processing fails, a job retries it.
4. In the moderation queue an admin approves or rejects (with a reason the creator sees). On approval the variants are **copied** to the public folder with long-lived cache headers; originals never become public.
5. A removed or rejected item has its public files deleted.
6. Pages use one `<Img>` component: `<picture>` with AVIF and WebP sources and `sizes`, width and height set (no layout shift), the blur preview as the background, `loading="lazy"` except the first screen's main image (`fetchpriority="high"`). A phone never downloads the desktop size.
7. Videos: the creator pastes a YouTube, Vimeo or Instagram link. The server checks the address pattern, fetches the cover picture (YouTube and Vimeo) and stores provider and id. The page shows the cover with a play button; the player loads only after a tap (YouTube through its privacy-enhanced address). Instagram is a link out, not an embed.

About-page photographs are different: they are site content, not uploads. `pnpm images:build` makes their sizes once from the original and the finished files are committed (BLUEPRINT section 4.4).

---

## 6. Design tokens

All values come from the approved preview. The build names them as CSS variables; Tailwind reads the variables. The attribute `data-theme="light|dark"` on `<html>` switches them.

### 6.1 Colour (light / dark) with contrast checked by script on 2026-12-20

| Token | Light Editorial | Dark Studio | Use |
|---|---|---|---|
| `--bg` | #F5F6F8 | #0A1226 | page surface |
| `--bg-2` | #E9ECF1 | #101A34 | second surface (alternating sections, footer) |
| `--card` | #FFFFFF | #0E1730 | cards, search box |
| `--fg` | #0A1224 | #F1F4FA | text |
| `--muted` | #4D5870 | #A5AFC4 | secondary text |
| `--accent-text` | #46557A | #B9C5DE | labels, links, italic emphasis (text only) |
| `--bracket` | #7C89A6 | #9FABC2 | viewfinder brackets and decorative fills (never small text) |
| `--line` | rgba(10,18,36,.15) | rgba(241,244,250,.18) | hairlines (decorative) |
| `--field-border` | rgba(10,18,36,.55) | rgba(241,244,250,.55) | form field edges (new; needed for 3:1) |
| `--btn-bg` / `--btn-fg` | #0A1224 / #F5F6F8 | #F1F4FA / #0A1226 | primary button |
| `--danger` | #A3262A | #FF9AA0 | errors (new) |
| `--ok` | #1F6B4A | #7FD1A7 | success (new) |
| `--warn` | #8A5A00 | #E8B04A | warnings (new) |
| Scrim colour | #0A1226 in both themes | | opening band on Our Story, join band, photo captions |

Measured contrast (text needs 4.5:1, edges and focus rings 3:1):

| Pair | Light | Dark |
|---|---|---|
| `--fg` on `--bg` / `--bg-2` / `--card` | 17.3 / 15.8 / 18.7 | 16.9 / 15.6 / 16.1 |
| `--muted` on `--bg` / `--bg-2` / `--card` | 6.6 / 6.0 / 7.1 | 8.5 / 7.8 / 8.1 |
| `--accent-text` on `--bg` / `--bg-2` / `--card` | 6.8 / 6.2 / 7.4 | 10.7 / 9.9 / 10.2 |
| `--danger`, `--ok`, `--warn` (lowest of the three surfaces) | 6.2, 5.4, 5.0 | 8.5, 9.5, 8.8 |
| Button text on button | 17.3 | 16.9 |
| `--bracket` on `--bg` (decorative, 3:1 is a comfort target) | 3.2 | 8.1 |
| `--field-border` on `--card` | 4.1 | 5.6 |
| Focus ring (`--accent-text`, 2px, 2px offset) | 6.8 | 10.7 |
| Scrim text `#F1F4FA` / mist `#B9C5DE` on midnight | 16.9 / 10.7 | same |
| Hairline `--line` on `--bg` (decoration only) | 1.4 | 1.7 |

A unit test recomputes this table from the CSS file so the numbers cannot drift.

### 6.2 Type

Fonts: Cormorant Garamond (500, 500 italic, 600) for headlines, only at 26 px and above; Montserrat (variable, 400 to 600) for text and labels. Self-hosted through `next/font`; Latin and Latin-extended; Devanagari families added when Marathi and Hindi go live (Noto Sans Devanagari for text, Tiro Devanagari or Noto Serif Devanagari for headlines). Serif sizes are about 10% larger than a usual serif (the preview multiplies by 1.1; the main headline by 0.86 of its base).

| Role | Phone | Wide | Line height | Notes |
|---|---|---|---|---|
| Display (h1) | 37.8 px | 39.6 px at 561 px, up to 75.7 px | 0.98 | `clamp()`; the preview's 44 px headline times its Type B factor 0.86 |
| h2 | 37.4 px | up to 66 px | 1.02 | |
| h3 large (vision points) | 37.4 px | 44 px | 1.05 | |
| h3 extra large (beliefs) | 41.8 px | 48.4 px | 1.04 | |
| h3 card (creator, founder) | 28.6 px | 28.6 to 35.2 px | 1.08 | |
| Lead (serif paragraph) | 26.4 px | up to 39.6 px | 1.18 | Our Story first paragraph |
| Body | 16 px | 17 px | 1.5 | 60 to 70 characters per line; inputs always 16 px |
| Small | 14 px | 14 to 15 px | 1.5 | |
| Eyebrow and labels | 11.5 px | 12 px | 1.5 | uppercase, tracking 0.14em on phones and 0.2em above, weight 500 |

### 6.3 Space, grid, shape, depth

- **Spacing:** 8 px rhythm: 8, 16, 24, 32, 40, 48, 64, 80, 96, 128 (4 px only inside tiny parts). Section padding: 56 px phone, 64 px tablet, 84 px desktop.
- **Grid:** 12 columns, 20 px gap. The page container is 1240 px wide including its side padding of 20 px (phone), 24 px (tablet) and 40 px (desktop), so the text column is 1160 px on a desktop (this is how the preview's `.wrap` behaves). From 1920 px the container grows to 1440 px; full-bleed bands and images get bigger rather than the text.
- **Breakpoints:** phone ≤ 560 · tablet 561 to 900 · laptop 901 to 1209 · desktop 1210 to 1439 · wide 1440 to 1919 · ultra 1920 and up. The header menu folds into the button below 1210 px (the six links stop fitting).
- **Radii:** cards and tiles 3 px; trust and place tiles 6 px; enquiry card 8 px; bottom sheet top corners 18 px; hero deck cards 28 px; buttons, chips and the search box fully round. Cards on Our Story and the creator cards: 3 px, hairline, no pills, no round buttons.
- **Shadows:** almost none. Allowed: the top deck card (deep), the shortlist tray, suggestion list and toasts (soft). Never clipped into a box.
- **Layers:** header 50 · shortlist dock 55 · overlay and sheets 100 · toast 120. Sticky header and bottom tray add `scroll-padding` so focus is never hidden behind them.
- **Brackets:** one `<Brackets>` component (two corner marks, 2 to 3 px stroke, sizes 22, 28, 40, 64 px). Used on hover frames, active cards, focus states, the tray, the opening band, section transitions and the image-to-creator transition. Not everywhere.

### 6.4 Motion tokens

Durations 150 ms (press), 250 ms (hover, small), 400 ms (reveal), 700 ms (deck fling, bracket draw-in). Easing `cubic-bezier(.2,.8,.2,1)`; deck spring-back uses a small overshoot. `prefers-reduced-motion`: every transition and animation off, the deck's fling becomes a 150 ms fade.

### 6.5 Theme switching

A tiny blocking script in `<head>` reads `localStorage.theme` (default `light`, decision 5), sets `data-theme` before the first paint (no flash), and sets `color-scheme` and the browser bar colour. No cookie, so pages stay cacheable.

---

## 7. Wireframes and flows

Phone first (375 to 430 px). "|" lines are screen edges. Every tap target is at least 44 px. For each screen, the wide-screen recomposition is described under it.

### 7.1 Home

```
+------------------------------+
| FRAMESETU             (o)  =  |   sticky, 60px
+------------------------------+
| PHOTOGRAPHY . FILMS . BEAUTY |
| Find the artist              |
| behind the look.             |
| Browse real work by ...      |
| ( o  "Bridal makeup in Alib.)|   suggestions open ABOVE the deck
| Popular: [Bridal][Candid] -> |   one swipeable row
| +--------------------------+ |
| | style deck (full bleed)  | |   fan visible; swipe either way
| |   HD Bridal     04 / 08  | |
| +--------------------------+ |
| (<)  - - = - - -  [Next >]   |
+------------------------------+
| GET INSPIRED                 |   second surface
| Start with a look you love.  |
| [All][Photo][Films][Beauty]> |
| +--------+ +--------+        |   6 tiles, 2 columns, then
| | tile   | | tile   |        |   [See all work]
| ...                          |
+------------------------------+
| Four worlds, one frame.      |   2x2 category tiles
| Not just who. How they see.  |   style tiles, swipe row
| Creators you can trust.      |   creator cards, swipe rail (78%)
| Raigad first. Maharashtra    |   two-row swipe rail of place tiles,
|   next.   [Raigad][Nearby]   |   Raigad / Nearby switch
| Shortlist three. Send one    |   how it works + adaptive enquiry
|   enquiry.                   |   card (preview only; the real form
| Verified means we checked.   |   is in 7.5)
| [midnight band] Your work    |   Join as a Creator band
|   deserves its frame.        |
| footer                       |
+------------------------------+
| tray: (1)(2)(3) Compare Enq. |   floats above the tab bar
| Home  Search  Shortlist  Join|   tab bar (task tabs; no Our Story)
+------------------------------+
```

Wide: two-column hero (text, search and chips left; deck right); the feed as a three-column masonry; categories as a 7/5 and 5/7 asymmetric grid; styles as a row of tall cards; creators four across; places a staggered five-column tile grid; "how it works" next to the live enquiry card; trust three across; the join band; a four-column footer. Header: wordmark 190 px, six links, theme button, shortlist counter, "Join as a Creator".

### 7.2 Discovery feed (`/discover`)

```
+------------------------------+
| Start with a look you love.  |
| [All][Photo][Films][Beauty]> |
| [ Filters (2) ]   [ Sort v ] |   each opens a bottom sheet
| +----------+ +----------+    |
| | tile     | | tile     |    |   caption: style . sample creator . town
| | (save o) | |          |    |   (save) = add that creator to the shortlist
| +----------+ | tile     |    |
| | tile     | |          |    |
| +----------+ +----------+    |
| ... infinite scroll with "Show more" button as the no-JS fallback    |
+------------------------------+
Tap a tile --> "work peek" sheet: large image, style, place, occasion,
   creator card (name, town, verified level), [View profile] [Save]
   --> View profile: the image shrinks into the profile's album with the brackets (View Transitions where supported)
Filters sheet: category, service, style, occasion, place, budget, date, verified only, sort.
   Footer button: "Show 124 results". Filters live in the address bar.
```
Wide: filters become a left rail (sticky), the feed a three- or four-column masonry; the peek opens as a centred dialog.

### 7.3 Creator profile (`/creators/[area]/[slug]`)

```
+------------------------------+
| [cover 16:9, full bleed]     |
| Sample creator 01            |
| Photographer . Alibag        |
| (check) IDENTITY AND WORK    |   shown only at the Verified level
|         VERIFIED             |
| [ Get a quote ] [ Save 1/3 ] |
+------------------------------+
| Work | Services | About | Areas|   sticky section tabs
| Albums: shoot name, town,    |
| occasion, style  (12 photos) |
| +-----+ +-----+ +-----+      |   lightbox with focus trap;
| |     | |     | |     |      |   (Report image) on each
| Makeup: before/after pairs   |
| Salon: service menu + prices |
| Services and packages:       |
|  name, duration, what's in,  |
|  travel fee, from price      |
| Availability: weekly hours;  |
|  [check a date]              |
| About: story, experience,    |
|  languages                   |
| Reviews: "New"               |   never 0.0 (0)
| (Report profile)             |
+------------------------------+
| from Rs [price]  [Get a quote]  |  sticky bar
+------------------------------+
```
Wide: content on columns 1 to 8; a sticky quote box on columns 9 to 12 (from price, service, event date, "Check availability", "Get a quote"). Page metadata and structured data per prompt section 7; `noindex` for demo or unapproved profiles.

### 7.4 Shortlist and compare

```
Tray (always one tap away):      Compare page (/compare?c=a,b,c)
+--------------------------+     phone: swipe sideways, one creator per
| (1) (2) (+)  [Compare]   |     column, labels stay on the left
|           [Get quotes]   |     [x] Show only differences
+--------------------------+     rows: portfolio (4 thumbnails) | services |
Stored on the device only;       starting price | packages | experience |
shared as a link.                places | verification level | reviews ("New") |
                                 availability for a chosen date |
                                 [Remove] [View profile]
                                 footer: [Send one enquiry to these 3]
```
Wide: a three-column table with the creator header row sticky.

### 7.5 Enquiry (bottom sheet on phones, centred dialog on wide screens; its address also works as a full page)

```
Step 1 Who            Step 2 Details         Step 3 Your number
+----------------+    +----------------+     +----------------+
| To: [A][B][C]  |    | Service        |     | Full name      |
|  (max 3)       |    | Event type     |     | Mobile +91 ... |
| Service  [v]   |    | Date    [ ]    |     | [Send code]    |
|                |    | Place          |     | [ _ _ _ _ _ _ ]|
|   [Continue]   |    | Budget band    |     | Email (opt.)   |
+----------------+    | Style          |     |  for quote     |
                      | + fields for   |     |  alerts        |
                      |   the type     |     |   [Continue]   |
                      |   [Continue]   |     +----------------+
                      +----------------+
Step 4 Review and consent                     Done
+--------------------------+                  +----------------------+
| Summary of your answers  |                  | Reference FS-XXXXXX  |
| [x] Share my details with|                  | Creators have up to  |
|   A, B and C so they can |                  | 72 hours to reply.   |
|   reply. They first see  |                  | [Track this enquiry] |
|   event details, first   |                  | Save this link.      |
|   name and area.         |                  +----------------------+
| [ Send enquiry ]         |
+--------------------------+
```
Fields come from `enquiry_form_definitions` (a base set plus a category set: wedding photography asks dates and coverage; makeup asks type, date, place and home service; salons take appointment-style requests). All fields are labelled, 16 px, with inline errors and the keyboard's right type (`tel`, `email`, one-time code). Progress is kept if the sheet is closed by mistake.

### 7.6 Creator onboarding

```
+------------------------------+
| Step 3 of 7   Profile        |   progress bar; Save and exit
| ---- ---- ---- ==== ---- ----|
| Business name                |
| Tagline                      |
| About you  (counter)         |
| Profile photo   [Upload]     |
| Languages  [Marathi][Hindi]..|
| Experience (years)           |
+------------------------------+
| [ Back ]          [ Continue ]|   fixed bottom bar, safe-area aware
+------------------------------+
Step 6 Portfolio: "8 of 8 minimum added" meter; albums list; [Add photos]
  opens the phone's photo picker; each photo shows upload progress, then
  "Waiting for review"; fields per album: shoot name, town, occasion, style.
Step 7: the rights declaration text (versioned), a checkbox, [Submit for approval].
After submit: "Pending. We aim to review within 2 working days."
```
Wide: a left step list, form in the middle, a live preview of the public card on the right.

### 7.7 Creator inbox

```
+------------------------------+
| Enquiries   [New 3][Open][All]|
| +--------------------------+ |
| | Wedding photography      | |
| | 14 Feb . Alibag . Rs 1-2L| |
| | Priya . sent to 3        | |   first name and area only
| | Replies close in 41 h    | |
| +--------------------------+ |
| (more cards)                 |
+------------------------------+
Open one: all event details; [Accept] [Decline].
After Accept: full name, phone, [Call] [WhatsApp] (if consented), [Send quote]:
amount, what's included, valid until (required) -> sent; later [Mark booked] [Close].
```
Wide: list on the left, detail on the right.

### 7.8 Admin (built for a phone first)

```
+------------------------------+
| Admin   Approvals 7 . Verify 2|   tabs scroll sideways
| Moderation 23 . Reports 1 ..  |
| +--------------------------+ |
| | Sample creator 05        | |
| | Makeup . Panvel . 12 items| |
| | Checks: phone ok email ok | |
| |  8+ items ok  rights ok   | |
| | [Open]                   | |
| +--------------------------+ |
Detail: profile as the public will see it, checklist, [Approve] / [Reject + reason].
Moderation: one item at a time, large image, style and alt text editable,
  [Approve] [Reject + reason]; on wide screens a grid with A and R keys.
Verification: checklist (a) to (d), a private document viewer (link expires in 5 min),
  method and date fields, [Record decision]; documents deleted after.
Other admin pages: reports, enquiries (read), taxonomy, places, users, simple counts, settings, audit log.
```
Wide: left menu, a table, and a detail panel.

### 7.9 Our Story and the About page states

See BLUEPRINT section 4 (phone and wide wireframes, improvements, missing-photo table).

---

## 8. Motion and performance

### 8.1 Budget (checked on every build; Lighthouse "mobile" profile = a mid-range phone on slow 4G)

| Measure | Target |
|---|---|
| Largest Contentful Paint | 2.5 s or less |
| Layout shift | under 0.1 |
| Interaction delay (INP) | under 200 ms |
| Lighthouse mobile score | 90 or more on home, profile, feed, Our Story |
| Scroll | 60 fps; no long tasks while scrolling |
| JavaScript at first load | home 150 KB or less (compressed), other public pages 120 KB or less |
| CSS | 40 KB or less (compressed) |
| Fonts | 4 files, about 120 KB total; `font-display: swap` with a matched fallback to avoid shifts |
| Images in the first screen | the main image 90 KB or less on a phone; all first-screen images 400 KB or less |

I can measure lab numbers here. Real-phone feel and 60 fps scrolling need your phone; each pass includes a short checklist, and I treat field results you report as bugs.

### 8.2 How pages stay fast

- Pages are built on the server and cached; an admin approval or edit refreshes only the pages it affects. Private pages are never cached.
- JavaScript only where there is interaction: the deck, search box, shortlist tray, sheets, forms, uploads. Everything else is plain HTML and CSS.
- The first screen's main image is in the HTML, has a fixed size, and `fetchpriority="high"`. Everything else is lazy.
- Third-party scripts: Turnstile only on pages with a form it protects; YouTube only after a tap.
- No images are optimised at request time (no per-image fees); sizes are made once at upload.

### 8.3 Motion plan

| Element | Trigger | Technique | Reduced motion |
|---|---|---|---|
| Hero deck | drag, flick, buttons, keys | pointer events, transform and opacity, one frame at a time | fade only |
| Block reveals | scroll into view | fade and rise (transform, opacity), once | none; content visible |
| Brackets | hover, focus, the opening band | CSS pseudo-elements; one draw-in on the band | static |
| Place tiles, creator cards | hover (desktop) | border and bracket fade; no lift on phones | none |
| Feed to profile | tap a tile | View Transitions API, with a plain fade as fallback | none |
| Smooth scroll | desktop only | Lenis, loaded after first paint | off |
| Sheets and dialogs | open and close | transform and opacity, 250 ms | instant |

Not used: parallax, scroll-jacking, auto-playing video, per-letter animation, looping animation. clip-path only for reveals and only after a check on a mid-range Android (not available here; it is on your checklist). Order of priority when things conflict: usable, then fast, then beautiful, then flashy.

### 8.4 Deck details to test

A release past about a fifth of the card width (preview uses 22%) or a flick faster than 0.6 px per ms commits; otherwise the card springs back with a small overshoot. The queue is shuffled and refilled so the same style never shows twice in a row or twice in the visible stack. A unit test simulates 400 swipes and fails on a repeat or a lopsided spread (the preview's own check gave an even spread). Previous returns the last dismissed card; keyboard arrows throw left or right; only the top card is focusable.

---

## 9. Security, privacy, accessibility, tests

**Security.** Row-level security on every table (tests prove it). The service key only on the server. Input checked on the server with the same Zod rules as the browser. Content Security Policy, secure headers, cookies that are secure, HTTP-only and `SameSite=Lax`. Upload type checked from the file's first bytes, size limits, location data stripped. Rate limits (database function) plus Vercel firewall rules for floods. Honeypot field and Turnstile on sign-up, OTP and enquiry. `audit_log` for admin actions. Backups: Supabase Pro includes daily backups and point-in-time recovery is a paid add-on (both from my own knowledge, to be confirmed at setup; I will ask before adding anything paid). All secrets in environment variables, each documented in `.env.example`; only a short list may start with `NEXT_PUBLIC_`.

**Privacy.** Collect the minimum. Aadhaar numbers are never collected or stored. ID files in a private store with short-lived links, deleted after the check. Creators' WhatsApp numbers and customers' phone numbers are private fields, shown only as in section 2.2. Consent text is versioned and stored with time and named recipients. Site counts keep no cookies and no personal data. Retention and deletion rules are written down for the lawyer review (India's DPDP Act). The cookie page lists the essential cookies and the two third parties (Turnstile, YouTube after a tap).

**Accessibility (WCAG 2.2 AA).** Semantic HTML; one `h1` per page; keyboard use everywhere; visible focus (the accent ring, 3:1 or better); targets at least 44 px (the standard asks for 24); a button alternative to every drag (the deck); focus traps in sheets and lightboxes, focus returns on close; labelled fields and inline errors; alt text on every photograph (a photo cannot be approved without it); live regions for the deck status and form results; reduced-motion support; sticky header and tray never hide the focused item; sign-in has no cognitive puzzle.

**Tests.**

| Kind | What |
|---|---|
| Unit (Vitest) | Zod schemas; enquiry rules (cap, duplicates, max 3, expiry times); state machines; consent versioning; money formatting (`₹1,25,000`); search parsing; deck queue; contrast table; About copy equals Appendix A with the three changes |
| Database (pgTAP) | every cell of the access table in 2.2; demo data refused in production; audit log is append-only |
| Component | founder cards with 1 to 4 founders, long text, missing photo, with and without story; forms with errors |
| End to end (Playwright) | phone and desktop sizes: browse, search, shortlist, compare, enquire with a dev OTP, creator onboarding, inbox, admin approval; every header, footer and menu link returns 200; both themes |
| Accessibility (axe) | all public pages in both themes at 375 px and 1440 px |
| Speed (Lighthouse CI) | the budget in 8.1, run in `pnpm check:perf` |
| Static checks | ESLint, Prettier, `tsc --noEmit`, `pnpm build` |

Known limit: everything here runs in Microsoft Edge and Chromium on this machine. Safari on iPhone and Firefox are not available to me; they are on your phone checklist.
