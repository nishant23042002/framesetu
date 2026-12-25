# Creator Studio, Join as a Creator and creator data: where we are and what is missing

Written 2026-12-24. Plain English, for the owner. Everything marked **checked** was run on this computer during this pass; everything marked **not checked** was not.

---

## 1. The short answer

**Is `/dev/creator-studio` the final architecture? No.** It is a *design preview*: the real layout and behaviour of a creator editing their page, with the public profile drawn live beside it, but with sample content, nothing saved, and no uploads. It is the reference for how the final creator area should look and feel.

**The final architecture already exists on paper and half of it in the database.** `docs/BLUEPRINT.md` section 9 plans it:

| Final home | What it is | Pass | Status today |
|---|---|---|---|
| `/join` | Public "Join as a Creator" page and application | M3a | **Built now (application and review, see section 3)** |
| `/creator/...` | The creator's own area: dashboard, profile, services, packages, albums, availability, enquiries | M3a, M3b, E3 | **Not built.** `/dev/creator-studio` is its design |
| `/admin/...` | Admin: approvals, verification, moderation, taxonomy, users, settings, audit log | M3b, M5a, E4 | **Only the applications queue is built now** |
| `/creators/[area]/[slug]` | The public creator profile page | M2b | **Not built.** The preview inside the Studio is its design |
| Database | creators, services, areas, packages, albums, portfolio, availability, verification, reports, audit log, security rules | M1a | **Built and tested** (plus the new `creator_applications` table) |

So the Studio is the *design*; M3a and M3b are the *build* that turns it into the real thing, saving to the database that already exists.

---

## 2. What changed in this pass

1. **Join as a Creator is live on the home page.** The band was redesigned earlier and was hidden by the `creatorSignup` switch. The switch is now on, so the home band, the header "Join as a Creator" button and the footer link all appear, and lead to `/join`.
2. **`/join` is a real application.** A person signs in with their mobile code, fills the setup (the same 8 plain steps as the Studio, plus a "show us your work" step and a final "check and send" with three confirmations), and sends it. It is saved in a new table, `creator_applications`.
3. **An admin reviews it** at `/admin/applications`: reads every answer, sees what does not match our service and place lists yet, and chooses *Approve*, *Ask for changes* or *Decline*, with a note. A fresh sign-in code is required to decide, and every decision is written to the audit log.
4. **Approving creates the creator profile as a plain draft** (categories, services and places filled in where they match our lists). It does **not** put anyone on the website. Going live still needs the portfolio and a second approval (section 4).
5. **The 12 placeholder creators were replaced.** "Sample creator 01" and so on are now made-up but realistic businesses, three per category, with towns, services, experience and starting prices, shaped like the real answers. They still carry the demo flag, so they never reach production and `pnpm db:purge-demo` removes them.
6. **The Studio itself** was reworked from the five real creators' answers (messy prices, wide service areas, gear lists, Marathi About, teaching).

**Checked:** type check, lint, 227 unit tests, the database tests (including 8 new ones for applications), the production build, and one full run by hand: a demo person applied, the demo admin approved, and a draft profile with 2 categories, 2 services and 5 places appeared, with the decision in the audit log. (The test rows were deleted afterwards.)

**Not checked:** the application on a real phone, in Marathi, in dark mode, or with a screen reader; any production or staging deployment.

---

## 3. How joining works now

```
Visitor -> home page "Join as a Creator" -> /join
   -> signs in with a mobile code (proves the number)
   -> fills the application (8 steps + check and send, 3 confirmations)
   -> row in creator_applications, status "submitted"
Admin -> /admin/applications -> reads it
   -> Approve: draft profile created (creators + categories + services + areas), creator role granted
   -> Ask for changes: applicant sees the note and sends again
   -> Decline: applicant sees the note
Creator (later, M3a/M3b) -> adds photos and videos, accepts the rights wording, sends the page for approval
Admin (later, M3b/M5a) -> approves the page -> it appears on the website
```

Rules in the database (tested): one open application per person; an applicant can only apply as themselves, cannot set a decision, and can edit only while the team has asked for changes; phone, email and answers are private and left out of the audit log.

---

## 4. What is still missing before this is production ready

### 4.1 Things to build (the passes already planned)

| # | Missing piece | Why it matters | Planned pass |
|---|---|---|---|
| 1 | **Creator area** (`/creator`): dashboard, profile, services, packages, areas and availability editors that *save to the database* | Today the Studio forgets everything on reload | M3a |
| 2 | **Photo and video upload and processing** (private storage, resizing, removing hidden location data, duplicate detection, alt text) | A profile without photos is not credible. The database already has `albums` and `portfolio_items`; the upload code and storage rules do not exist | M3b |
| 3 | **Moderation queue** for photos and profiles | Every photo should be looked at before customers see it | M3b |
| 4 | **Public creator profile page** and SEO | The cards on the home page have nowhere to go yet | M2b |
| 5 | **Go-live step**: "send my page for approval" (database rule: needs 8 portfolio items, verified mobile and email, rights declaration) and the admin approval of the page | Closes the loop after an application is approved | M3a, M3b |
| 6 | **Verification workflow and badge** (ID check, ownership of the portfolio, reverse image search). The tables exist; no screens | The guide is firm: registration alone never gives Verified | M5a |
| 7 | **Enquiries**: customer form, creator inbox with the nine statuses, admin assignment, history, customer confirmation | The reason creators join. Architecture approved, nothing built | E1 to E5 |
| 8 | **Notifications**: email to the creator and admin for new applications, decisions and enquiries; later WhatsApp and SMS | Today nobody is told an application arrived. The admin must open the page | E5, plus a small alert for applications |
| 9 | **Admin shell**: navigation, users, settings, taxonomy and places editors, audit log view | Only the applications queue exists | M5a |
| 10 | **Marathi**: the site and the creator area are English only. Creators can write their About in Marathi, but nothing translates labels or menus | Most creators and customers in Raigad prefer Marathi | after M3a |
| 11 | **Analytics** (profile views, enquiry counts) | The guide asks for them, without promising bookings from views | M5a, E6 |
| 12 | **Reviews** | Phase 2 in the guide and the blueprint. Database tables not created | later |
| 13 | **Legal pages and the exact rights and consent wording** | Placeholder wording only; needs a lawyer | M5b |
| 14 | **Hardening**: spam protection on public forms, security review, load check, backups and a restore test, accessibility and speed pass | Launch gate | E7, M5b |

### 4.2 The Studio asks for things the database cannot hold yet

The real creators' answers need these. Each is a small migration and a form change; **none is built**. For now the application keeps everything in its private `payload`, so nothing is lost, but the draft profile only receives what the existing columns can hold.

| Studio field | Database today | What is needed |
|---|---|---|
| About in English **and** Marathi | one `about` plus a `lang` | a second about field, or about stored per language |
| Starting price **with a unit** (per day, per event) | `from_price_minor` per service, no unit | a unit column |
| Two base towns; many places beyond Raigad | one primary area; **places seeded: Raigad towns and a few cities** | more places (Pune, Satara, Nashik and so on) and a "based in" flag for two |
| Services like baby shower, pre-birthday, model shoot, videography types | 25 starter services, **not yet confirmed by you** (`taxonomy.confirmed_by_client` is false) | you confirm the list, then we add what real creators offer |
| Style (candid, traditional) at the creator level | styles only on albums and photos | a creator-styles link |
| Gear, team size | nothing | columns or a small table |
| Courses and teaching | nothing | a small table |
| More than one phone, call and WhatsApp choices | the sign-in number only; one WhatsApp field with consent | a contacts table |
| Instagram, YouTube, Facebook | nothing | columns |
| Per-album permission from the people photographed | one rights declaration per creator | a per-album consent record |
| Availability: busy dates | `availability_blocks` exists | editor only |

### 4.3 Things only you can do

- **A mobile-code provider.** In production there is no text-message provider, so `sign-in` offers email codes only. The database will not let a creator submit a page without a *verified mobile number and email*. Until an SMS company (with its legal registration, called DLT) is chosen and connected, real creators cannot finish. See `docs/MESSAGING-PAPERWORK-CHECKLIST.md`.
- **An email sender** on the `velocityventuresgroup.in` domain (or the real domain), so decisions and enquiries can be emailed.
- **Confirm the service and place lists** (taxonomy), and the wording creators accept.
- **Lawyer:** Terms, Privacy, the rights and consent wording, and the retention period for personal data.
- **Paid plans:** Vercel Pro and Supabase Pro at launch (blueprint section 9). You create the accounts; I never do.
- **Apply the database change** on staging and production. The new table is in `supabase/migrations/20261224100000_creator_applications.sql`. Locally it was applied directly; on staging it needs `supabase db push`.
- **Decide who the two admins are**, and their email addresses for alerts (already decided in principle in `docs/ENQUIRY-TRACKING-DECISIONS.md`).
- **Ask the five creators** who shared their details whether they want to join, and have them apply themselves at `/join`. I did not put their names, numbers or businesses anywhere on the site.

### 4.4 Decisions I assumed, so you can change them

1. A creator's phone number is **not** shown on their page. It is shared with the customer only after the creator replies to an enquiry.
2. Approving an application creates a **draft** profile, not a live one.
3. The FrameSetu team can fill the Studio **on behalf of** a creator (the "FrameSetu team" switch in the Studio). That mode exists only in the design preview; the real entry screen is not built.

---

## 5. Placeholder creators

Twelve, three per category, defined in `supabase/seed/demo/01_demo_accounts_and_creators.sql`:

| Category | Placeholder businesses |
|---|---|
| Photography | Sahyadri Frames, Konkan Lens Studio, Pen Pixel Stories |
| Films and videography | Alibag Cine Co., Karjat Reels and Films, Panvel Motion Works |
| Beauty and makeup | Glow by Ananya, Riya Makeovers, Kavya Airbrush Studio |
| Salon and beauty | Sahyadri Salon and Spa, Karjat Nail and Spa Lounge, Panvel Glow Parlour |

They are **made up**. Each says in its profile text that it is a placeholder, each keeps the demo flag, and the database refuses demo rows in production. To refresh them locally, run the seed file again (it updates in place). The home page keeps the data for up to an hour, so restart the dev server to see changes at once.

They sit in the same tables the real creators will use, so cards, towns, services and prices on the home page come from the database exactly as they will for real creators. When the public profile page (M2b) is built, these placeholders will fill it too.

---

## 6. Where everything is

- Application: `web/src/app/[lang]/join/` (page and action), `web/src/components/studio/ApplyForm.tsx`, rules in `web/src/lib/creators/application.ts`
- Admin review: `web/src/app/[lang]/admin/applications/`, taxonomy matching in `web/src/lib/creators/map-application.ts`
- Database: `supabase/migrations/20261224100000_creator_applications.sql`, tests in `supabase/tests/04_creator_applications_test.sql`
- Design preview: `web/src/components/studio/`, `web/src/config/creator-studio.ts`, page `/dev/creator-studio`
- Tests: `tests/unit/application.test.ts`, `map-application.test.ts`, `studio-parse.test.ts`, `creator-studio.test.ts`, `tests/e2e/join.spec.ts`

---

## 7. Update: the blocker pass (same day)

After the report above, the blockers that stopped a real creator from going live were built. What is now done, and what is still open.

### Built and checked

| Blocker | What exists now | How it was checked |
|---|---|---|
| **Text messages in production** | A provider layer with two real choices: **Twilio** (Messages API) and a **gateway** adapter for any Indian SMS company, written in settings (address, headers, body with `{code}` and `{phone10}` placeholders). Development keeps the developer outbox. A half-filled provider counts as "none", so the sign-in page never offers a mobile code that cannot arrive. Timeouts, busy-versus-refused handling, and no code or number in any error or log | 11 unit tests with a pretend network. **Not tested against a real SMS company**: no account exists. The gateway's request must be checked against the chosen company's own current documentation |
| **A creator area** (`/creator`) | Overview with the go-live checklist, a **profile editor that saves to the database** (the same blocks as the Studio), email check by 6-digit code, rights confirmation, "send my page for approval" | End-to-end test, plus 4 unit tests for the save and reopen mapping |
| **Photos** | Upload straight to private storage (so size limits of the host never apply), then the server checks the file, removes hidden camera and location details, makes three WebP sizes and a blur preview, spots duplicates, and queues it for the team. Alt text required | End-to-end test (8 uploads) |
| **Photo moderation** (`/admin/photos`) | Approve or reject with a reason, done with the admin's own session so the audit log names them | End-to-end test |
| **Page approval** (`/admin/pages`) | Approve (goes live) or send back with a reason; needs a fresh sign-in code | End-to-end test |
| **Public creator page** (`/creators/[area]/[slug]`) | Server-drawn page from the public views only; approved photos only; wrong area redirects to the right one; search-engine data; placeholders marked "do not index". Home-page cards now link to it. `sitemap.xml` lists approved real creators in production | End-to-end test |
| **Database** | `public_details` and `private_details` on creators (the private one is never in the public view or the audit log); two storage buckets (originals private, website copies public). 14 new database checks | `pnpm db:test` passes |

The full path was run end to end on this computer: an approved applicant verified an email, saved a profile, added 8 photos, sent the page, an admin approved the photos and the page, and the public page showed the work.

### Still open

- **Real SMS company**: choose one, finish the telecom registration, fill in the settings (`web/.env.example`). Then run one real code to your own phone.
- **Email sender**: the sign-in and email-check emails use Supabase's built-in sender. A production sender on your domain is needed. The email-check email needs the new template (`supabase/templates/email-verify-code.html`, set in `supabase/config.jsonc`); on the hosted project the same template must be set in the Supabase dashboard.
- **Staging and production database**: both new migrations (`20261224100000`, `20261224110000`) must be pushed with `supabase db push`. Locally they were applied directly.
- **Email to the team and the creator** when an application arrives or is decided, and when a page is approved: not built. The admin must open the queues.
- **Packages, availability and albums editors** in the creator area: not built (the database has them). Not blockers for going live.
- **Verification (the Verified badge)** screens: not built.
- **Public page**: it is correct and complete but plain. The final visual design is the next step.
- **A missing creator page answers 200** with a "not found" message, not 404, because the page streams. It is marked "do not index". Fixing it properly means pre-building the approved pages, which comes with the final design.
- **Marathi** screens, **analytics**, **reviews**, **enquiries (E1 to E5)**, **legal pages**: as in section 4.1.

---

## 8. Update: the creator subscription and the redesigned Creator Studio (2026-12-25)

Written for the owner. The request was a self-registration and creator-dashboard system with a free sign-up, a Rs 999 monthly subscription, admin approval, and creator and admin areas fully apart from the customer site. This table is the audit: what already existed, what was missing, what was built.

| Requirement | Before this pass | Now |
|---|---|---|
| Register on the website, verify mobile with a code | Built (`/join`, one sign-in) | Same |
| Name, business name, category, services, experience, areas, Instagram and social links | Built (profile editor, 8 steps) | Same |
| **Profile photo or business logo** | Missing | **Built**: upload in Profile, shrunk on the phone, re-encoded on the server, shown on the public page |
| **Service packages and prices** | Only a "starting price"; the packages table was unused | **Built**: Packages screen (add, edit, hide, remove; price, hours, inclusions, travel charge). Shows on the public page at once |
| Portfolio photos | Built, with team check | Same |
| Portfolio videos | A YouTube link field only | Unchanged (see open list) |
| **View customer enquiries** | Missing | A screen with an honest empty state. The real inbox is pass E3 (architecture approved, not built; the enquiry database is untouched, as agreed) |
| **Subscription status and validity** | Missing | **Built**: status, valid until, days left, ending-soon warning, number on the menu when it needs attention |
| **Renew manually** | Missing | **Built**: Pay / Renew button. A renewal starts after the current month ends, so nothing is lost |
| **Registration free, Rs 999 a month** | Not stated | **Built and stated plainly** on `/join` and the subscription screen, in the wording of your invitation letter (including the business-economics example and "does not guarantee a fixed number of enquiries") |
| **Pay on the website** | Missing | **Built** with Razorpay (code written, **not run against a real account**) and a **test checkout** for development and staging that behaves the same and moves no money |
| **Payment history and receipts** | Missing | **Built**: every payment recorded, receipt numbers `FS-2026-000001`, history in the creator's area |
| **Pending approval, admin approves or rejects** | Built (application review, then page review) | Same. Registration free; the page is reviewed before anything is shown |
| **Only approved and paid creators are public** | Approved only | **Built in the database**: every public view runs through one rule, so a lapsed creator disappears by itself with no job. Checked by database tests |
| Admin: see who has paid, record a cash or UPI payment | Missing | **Built**: Subscriptions screen with counts, money received this month, and "record a payment" (needs a fresh sign-in code, keeps a note of who and why) |
| Creator and admin areas apart from customers | Built (roles, two doors) | Same |
| Simple, mobile friendly | Plain | **Redesigned**: dark welcome card with a four-step tracker (Build, Team approval, Subscribe, Live) and the one thing to do next; tiles for subscription, page strength, portfolio, packages and enquiries |

### The path a creator walks now

```
Register (free) -> team approves the application -> build the page (profile, logo, packages, 8+ photos, email)
-> send it -> team approves the page -> pay Rs 999 -> LIVE on the website
                                          ^ renew each month; if it lapses the page is hidden, nothing is deleted
```

Payment comes **after** page approval on purpose: nobody pays before knowing they are accepted.

### Decisions I took (change any of them)

1. A month is a calendar month from the payment; renewing early adds a month after the current end.
2. The fee is set in `web/src/config/billing.ts` (99,900 paise). Changing it affects future payments only; each payment stores its own amount.
3. A lapsed creator is hidden from the website but keeps their profile, photos and packages.
4. Placeholder creators count as subscribed outside production so the home page keeps its sample content.
5. A logo change goes live without the team looking at it (photos are checked one by one; logos are not yet).

### Checked in this pass

Type check, lint, 273 unit tests, 261 database checks (13 new ones for subscriptions), the production build, and 32 browser tests including the whole story: a creator builds a page, the team approves it, **it is invisible until the creator pays**, then it appears with the package on it. Looked at by eye: overview, subscription, test checkout, packages on desktop and phone widths.

**Not checked:** Razorpay with real money or even a test account; dark mode and Marathi on the new screens; the screens with a screen reader.

### Still open

- **You:** create the Razorpay account and give the test keys, then the live keys (`web/.env.example`). Razorpay needs business documents from you; I never create accounts. Until then production shows "Payments are not open yet".
- **You:** push the new migration `20261225100000_creator_subscriptions.sql` to staging and production (`supabase db push`).
- Before going live with real money, add Razorpay's webhook (so a payment still counts if the creator closes the browser right after paying). Today the browser confirms it. Not built.
- Reminder emails or messages before a subscription ends and receipts by email: needs the email sender (open since the earlier pass).
- Refunds, cancellation, invoices with GST: need your accountant's rules.
- Logo moderation; a video-link list for the portfolio; availability and albums editors; the real enquiries inbox (E3).
- Team management screen, subscription pause by the team, the final design of the public creator page.
