# FrameSetu: current architecture vs the proposed "Inquiry and Booking Tracking" plan (decision record)

> Record of the comparison and of the 12 owner decisions (all answered 2026-12-23 and 2026-12-24). The approved design that follows from it is `docs/ARCHITECTURE-ENQUIRY-TRACKING.md`.

Date: 2026-12-23. Written for the owner. **This is a comparison and a recommendation only. Nothing has been changed**, and the proposed plan is treated as an idea, not a requirement. The final architecture is for us to decide together after this report.

How to read it: section 1 is the one-page answer. Sections 2 to 4 are the evidence. Section 5 looks at it from each person's side (customer, creator, admin or owner, security, operations). Section 9 lists the decisions I need from you.

---

## 1. The one-page answer

**What is the same.** Both plans use one website and one central database, three kinds of people (visitor or customer, creator, admin), security enforced inside the database and not only in the screens, creators who only see their own work and cannot delete anything, and a permanent trail of who did what. A large part of what the new plan asks for in sections 7 and 8 (records, history, access control) is already designed or built in our foundation.

**What is different (the six things that matter).**

| # | Difference | Current plan | Proposed plan |
|---|---|---|---|
| 1 | Does the customer sign in? | Yes, by mobile OTP, one account per number | No account, no login, no dashboard |
| 2 | Who receives an inquiry? | Up to 3 creators at once; each can accept, decline or quote; customer compares | One assigned creator; admin can assign and reassign |
| 3 | What does the creator track? | 8 simple states, mainly "did they answer, did they quote" | 9 sales-pipeline states, final amount, remarks, event date |
| 4 | Who decides a booking really happened? | The creator (marks "booked") | The creator reports it, and the customer confirms it separately (WhatsApp/SMS link) |
| 5 | What does the owner get? | A simple admin panel and basic counts | A business dashboard: verified bookings, creator performance, monthly and yearly reports, Excel/CSV export |
| 6 | Messages to customers | Email only (no SMS except sign-in codes; WhatsApp only as a tap-to-open link) | WhatsApp or SMS confirmation links, plus follow-ups after 2, 7 and 15 days |

**My recommendation (details in sections 4 and 6).** Keep our foundation (database, security rules, creator profiles, sign-in for creators and admins, audit log, the home page). **Replace only the "enquiry" part** with the proposed plan's idea of *one assigned inquiry that is tracked until a booking is confirmed by both sides*, and improve it in seven places:

1. Keep "no customer account", but **verify the customer's mobile number once at submission** (a one-time code), without any login or dashboard. This protects the quality of every number the analytics depend on.
2. **Default: the inquiry goes straight to the creator the customer chose.** Admin sees everything and can reassign, and picks up inquiries that have no creator. Do not make the admin a gate for every inquiry.
3. **Show the customer's contact details to the assigned creator immediately** (your plan), because the inquiry now goes to one creator only. Record every time details are viewed.
4. Add a **history table for every status change** (who, when, from, to, note). Today's design does not keep this.
5. Treat "booking" as its own record, created when the creator reports "Booking Confirmed", holding the creator's figures and, in separate columns, the customer's confirmation. Never merge the two.
6. Build the messaging as a **replaceable layer** (a "message outbox"), start with email and admin-assisted WhatsApp/phone verification, and plug in the WhatsApp Business API or SMS once the paperwork is ready. That paperwork is the biggest outside dependency in the whole plan.
7. Define the reports precisely before building them (what counts as a "monthly booking", which date is used).

**Which is better for production?** For your stated goal (know exactly how many real bookings happen each month and how each creator performs), the **proposed plan's tracking model is clearly better** than our current "up to three creators and quotes" model. For safety, spam control and infrastructure, **our current foundation is stronger**. The best result is the hybrid in section 6.

**One thing I must flag first.** Your previous message said FrameSetu lets people *book* services "like ordering from Zomato". This plan says the opposite for now: "an inquiry-based marketplace... we do not want a full online booking and payment gateway." I changed the home page wording yesterday to "Book now / Confirm booking / Your creator confirms and turns up". If this plan is the direction, that wording **promises more than the product does** and should say "Request / Enquire / Get a call back" instead. See decision 1 in section 9.

---

## 2. What exists today (an honest snapshot)

| Layer | Built | Only planned (in the blueprint) |
|---|---|---|
| Website | Home page (all sections), Our Story, header, footer, shortlist (browser only, up to 3), sign-in page | Search, browse, category/style/place pages, creator profile pages, creator signup, dashboards, admin, enquiry flow |
| Database (Supabase Postgres, Mumbai) | 8 migrations: profiles, roles, taxonomy, creators and portfolio, verification, enquiries, quotes, consent, notifications, audit log, rate limits, jobs, public views, creator inbox view; **row-level security on every table**; guard triggers; 3 database test files (an access-matrix test checks each cell of the permissions table) | Photo pipeline, search index |
| Sign-in | Mobile OTP via Supabase, our own OTP rules (5 tries, 5 minutes, resend limits), session lengths (customer/creator 30 days, staff 12 hours), "fresh code" check for sensitive staff actions, a developer inbox for codes | A real SMS provider (blocked: needs a registered business entity for India's telecom DLT rules) |
| Messages | Table for in-app and email notifications | Sending code (no email or SMS sender is built yet) |
| Background jobs | A `jobs` table | The runner (cron route) is not built |
| Admin | Admin role and rules | Every admin screen |

So the important fact: **no enquiry, creator-dashboard or admin screen has been built yet.** Only the database foundation and the public home page exist. Changing the enquiry design now costs a database redesign of one area, not a rewrite of finished screens. This is the cheapest moment to change direction.

---

## 3. Side-by-side: topic by topic

Legend: **Same** = already matches. **Partly** = the idea exists but needs changes. **Different** = the plans disagree. **Missing** = nothing exists today.

| # | Topic | Current architecture | Proposed plan | Match |
|---|---|---|---|---|
| 1 | One website, one database | Yes (Next.js + one Supabase Postgres) | Yes | **Same** |
| 2 | Three access levels | Visitor / customer, creator, admin (plus moderator and verifier roles, which the admin holds at launch) | Customer, creator, admin | **Same** (ours is finer) |
| 3 | Database-level role security | Row-level security on every table, guard triggers, tests per permission | Required ("hiding buttons is not enough") | **Same** |
| 4 | Creator sees only own inquiries; cannot touch others' records | `creator_inbox` view shows only rows addressed to them; creators cannot change other fields | Required | **Same** |
| 5 | Creators cannot delete | No delete rights on enquiry tables for any app role | Required | **Same** |
| 6 | Permanent, append-only audit trail | `audit_log`, update/delete blocked even for the owner | Record every status change, creator update history, verification history | **Partly**: today's audit covers profiles, roles, settings, taxonomy, verification, moderation. It does **not** cover enquiry status changes or quotes |
| 7 | Customer needs no account | Customer must sign in (the enquiry row requires a customer account) | No account at all | **Different** |
| 8 | Unique inquiry ID | Random code like `FS-7K3M9Q`, unique | "Unique automatic Inquiry ID" | **Same** (ours is random, not sequential; see 4.9) |
| 9 | Inquiry form content | Version-controlled form definitions per category, stored in the database | Name, mobile, creator, service, date, location, budget, requirements | **Same** (ours is richer) |
| 10 | Who gets the inquiry | Up to 3 creators; each is a "recipient" | One creator, assigned; admin assigns and reassigns | **Different** |
| 11 | Admin notified of a new inquiry | Not designed (notifications go to creators) | Yes | **Missing** |
| 12 | Creator sees customer contact | Only after the creator accepts (first name and area before that) | Sees contact details; can call or WhatsApp | **Different** (timing) |
| 13 | Status list | sent, viewed, accepted, declined, quoted, booked, closed, expired | New, Contacted, Meeting Scheduled, Quotation Sent, Negotiation, Booking Confirmed, Completed, Cancelled, Lost | **Different** |
| 14 | Quotation and final amount | One quote per creator (amount, what is included, valid until) | Quotation details plus a final booking amount | **Partly** (no "final amount", no versions) |
| 15 | Remarks, event date updates | No remarks field; the event date is the customer's, creators cannot change it | Creator adds remarks and updates date | **Missing** |
| 16 | Admin assigns / reassigns | Not designed (the customer chooses recipients) | Core feature | **Missing** |
| 17 | Admin sees every inquiry and every creator's activity | Admin can read all enquiries; no activity timeline | Required, with status history | **Partly** |
| 18 | Customer confirms the booking (Yes/No link) | Not designed | Core feature, stored separately from the creator's report | **Missing** |
| 19 | "Awaiting verification" and disputes | Not designed | Required, admin reviews disputes | **Missing** |
| 20 | Messages to customers by WhatsApp or SMS | Email only; SMS only for sign-in codes; WhatsApp "tap to open", no sending | WhatsApp/SMS confirmation links and follow-ups | **Missing** (and an external dependency) |
| 21 | Automatic follow-ups at 2, 7, 15 days | Reminders only for creators (12 and 24 hours) and a 72-hour expiry; runner not built | Customer follow-ups, never treating silence as confirmation | **Partly** (the job idea exists, the content is different) |
| 22 | Business analytics, monthly and yearly | Only simple site counts planned | 11 metrics plus filters by date, category, creator | **Missing** |
| 23 | Excel / CSV export | Not designed | Required | **Missing** |
| 24 | Duplicate control | Same verified number + creator + service within 7 days gives a warning; daily cap of 3 per number | "Avoid duplicates wherever possible" | **Same** (needs adapting to no-login) |
| 25 | Protect customer contact data | Private columns, shown only through a view after unlock; no cached private pages; consent text stored | Restrict unauthorised access | **Same** |
| 26 | Spam and bot control | Turnstile, hidden field, database rate limits, OTP | Not mentioned | **Gap in the proposal** |
| 27 | Compare creators and shortlist | Browser shortlist of up to 3, compare page | Not mentioned (customer "selects preferred creator") | **Different** (the proposal drops multi-creator comparison) |
| 28 | Payments | None | None | **Same** |
| 29 | Creator self-signup and admin approval | Yes (nothing public until approved) | "Registered creators have a login"; "admin manages creators" | **Same** |
| 30 | Customer can track their inquiry | Yes, "My enquiries" and a secure tracking link | Not required ("no access to internal records") | **Different** |

Count of the 30 rows: 11 are the same, 4 partly match, 6 are different, 8 are missing, and 1 is a gap in the proposal. Most of the missing items are *additions* (admin tools, messaging, reports), not conflicts.

---

## 4. The big differences, one at a time (options, then my pick)

### 4.1 Customer without an account

| | Current | Proposed (as written) | Recommended |
|---|---|---|---|
| How | OTP, one account per number | Just a form | A form plus a **one-time code to prove the number**, no account kept |
| Customer effort | Two extra steps | Lowest | One extra step (about 20 seconds) |
| Fake or mistyped numbers | Almost none | **High risk**: anyone can submit anything | Very low |
| Spam load on creators | Low | Medium to high | Low |
| Customer can track later | Yes | No | Yes, via a private link that is sent after submission (no login) |
| Cost | OTP SMS cost | None | One OTP per inquiry (needs the SMS paperwork), or email code as fallback |

Why it matters: **every number in your analytics comes from these contact details.** An unverified phone number means the confirmation link in section 4 of your plan goes to the wrong person, and creators waste time on fake leads, which makes them leave the platform. If OTP is too heavy at launch, the fallback is: no OTP, but Turnstile plus rate limits plus duplicate detection, and the **customer-verification step then carries the whole proof**. That works but is weaker. I recommend verifying the number.

### 4.2 One creator or up to three, and the role of the admin

Your plan mixes two models: the customer "selects their preferred creator", yet the admin "assigns and reassigns". These can be combined:

| Model | How it works | Good | Bad |
|---|---|---|---|
| A. Direct, admin watches (**recommended**) | Customer picks a creator. The inquiry is assigned to that creator at once. Admin sees all, can reassign. Inquiries with "any creator" or an inactive creator wait for the admin | Fast for the customer; no bottleneck; admin stays in control | Admin must watch for stuck inquiries (the system should alert) |
| B. Admin first | Every inquiry goes to admin, who assigns | Full quality control | Slow (hours), the admin becomes the bottleneck, customers wait; you lose the "choose my creator" promise |
| C. Up to 3 creators (today) | Customer sends to 3; creators accept or quote; customer compares | Best for the customer's choice and price; creators compete | Hard to attribute "which one booked"; creators dislike competing blindly; messy tracking; harder for you to count bookings accurately |

For *your* goal (exact monthly booking counts and creator performance), **A is best**. Model C can come back later as an optional "ask up to three creators" feature once the single-creator tracking is solid; the data model should not rule it out.

### 4.3 When does the creator see the customer's phone?

Today: only after the creator accepts. The reason was that one customer's details went to three creators who might never reply. In your plan the inquiry goes to **one** creator, so that reason mostly disappears. Recommendation: **show it immediately**, but (a) only to the assigned creator, (b) record every time it is viewed or the call/WhatsApp button is used, (c) never show it to a creator after a reassignment, (d) add an admin-visible warning for unusual behaviour (for example one creator opening hundreds of contacts). This is the practical balance between usefulness and privacy.

### 4.4 The status pipeline

Your nine statuses are a good sales pipeline, but they mix *stages* and *outcomes*:

- Stages: New, Contacted, Meeting Scheduled, Quotation Sent, Negotiation, **Booking Confirmed**, **Completed**.
- Outcomes (an end): **Cancelled**, **Lost**.

What I would add, so reports are trustworthy:

- **Allowed moves** (a state machine enforced in the database, like our current one). For example you cannot jump from New to Completed, and nobody can "un-lose" without a note.
- **Required details at certain moves**: Booking Confirmed needs a final amount and an event date; Cancelled and Lost need a reason (a short list such as "price", "chose someone else", "no reply", "date not available"). Reason lists make the analytics far more valuable ("why do we lose inquiries?").
- Two system statuses your plan implies but does not name: **Unassigned** (waiting for admin) and **Awaiting Verification** (booking reported, customer not yet answered). Keep verification as a *separate* field, not another status in the same list (see 4.5).
- A plain rule for Lost vs Cancelled: Lost = never became a booking. Cancelled = was a confirmed booking that did not go ahead.

### 4.5 "Creator says booked" vs "customer says booked" (your most valuable idea)

I fully support storing these separately. A clean way: when the creator moves an inquiry to Booking Confirmed, the system creates one **booking record** with the *creator's claim* (final amount, event date, date reported). A second set of fields holds the *customer's response* (yes, no, none), the time, the channel and the amount the customer saw. A derived "verification state" is one of: not asked, awaiting, customer confirmed, customer denied (disputed), no response, resolved by admin (with the admin's name and note).

Two improvements:

1. The confirmation message should **show the amount, the date and the creator's name** for the customer to confirm, not only "did you book?". Otherwise "verified booking value" in your reports means "someone said yes" and not "the amount was right".
2. Add a second customer check **after the event date** ("was the service done?"). That gives a trustworthy "Completed", and the same moment is the natural time to ask for the review that the blueprint already plans for later.

### 4.6 Messaging: WhatsApp or SMS (the biggest dependency in your plan)

Your plan needs the system to *send* messages to customers: a confirmation link, then reminders at 2, 7 and 15 days. Today we can send none of these.

| Option | What it needs | Pros | Cons |
|---|---|---|---|
| WhatsApp Business API (through Meta directly or a reseller) | A verified business, a dedicated number, approved message templates, per-conversation fees | Best open rate and trust in India; buttons ("Yes", "No") can live inside the message | Setup and approval time; recurring cost; template rules |
| SMS | India's telecom DLT registration (a registered company, sender name, approved templates) | Reaches everyone | Same paperwork problem that already blocks our sign-in codes; links get lower trust; cost per message |
| Email | A sending domain (we already planned an email service) | Cheap, quick | Many customers will not give or read email; low response |
| Assisted (no automation) | Nothing extra | Zero cost, works on day one: the admin or creator taps a prepared WhatsApp message and sends it from their phone | Manual, does not scale, easy to forget |

**Recommended phasing.** Day one: confirmation links work on the website itself (the customer opens a private link), and the link is delivered by email if given and by an **admin-assisted WhatsApp message**. In parallel, start the WhatsApp Business API and DLT paperwork (the company behind the velocityventuresgroup.in email address may already be the right legal entity; to confirm with you). Build the sending layer once as a **message outbox** with channels (email, WhatsApp, SMS), templates, status, retries and a "do not contact" flag, so switching on a new channel later is a configuration change, not a rebuild. I have **not checked** current WhatsApp or SMS prices and rules today; they must be confirmed before choosing.

### 4.7 Automatic follow-ups

Fully compatible with the job design we already have. Needed rules your plan does not state: stop following up as soon as the customer answers or the inquiry reaches an end state; never more than the three messages; respect "stop" replies; send during daytime hours only; make follow-up wording neutral ("did you get in touch with X?") and never imply confirmation from silence (your plan already says this, and we should enforce it in code and in a test). A daily job is enough for 2, 7 and 15 days.

### 4.8 Analytics

The 11 metrics are clear, but two definitions decide whether the numbers can be trusted:

- **Which date counts?** "Monthly bookings" can mean the month the inquiry arrived, the month the booking was confirmed, or the month of the event. They give different totals. Recommendation: report **by confirmation month** for business volume, plus **by inquiry month** for conversion, and show which one each chart uses.
- **What is "verified value"?** Sum of the final amount only where the customer confirmed (and ideally confirmed the same amount). Show "reported but unverified" beside it, not hidden.

Also needed: IST month boundaries, creator-wise and category-wise tables from fixed database views (so every screen and every export uses the same definitions), and an export that cannot leak personal data by accident (exports contain phone numbers: admin only, logged, short-lived download).

### 4.9 The inquiry ID

Ours is random (`FS-7K3M9Q`). Good: unguessable. Weaker: not sortable, tiny risk of a collision (handled by a retry that is not built yet). Option: a **readable sequential ID with a month**, for example `FS-2612-0042`, plus a separate unguessable token for links. Easier for admin and creators to say over the phone, easier to audit gaps. Recommended: sequential display ID plus secret link token.

---

## 5. Each point of view

### 5.1 The customer
| | Current | Proposed | Recommended hybrid |
|---|---|---|---|
| Effort to enquire | Higher (code, account) | Lowest | Low (one code, no account) |
| Choice | Compare up to 3, see quotes side by side | One creator | One creator now; optional "ask more" later |
| Trust and privacy | Strong; details shared only after accept | Details go to the creator at once; customer has no proof of what was shared | Clear consent line naming the creator; private status link |
| Follow-up | Email only | WhatsApp/SMS nudges | Same, once the channel exists; risk of feeling nagged if overdone |
| Visibility | Tracking page | None | Private status page, no login |

### 5.2 The creator
| | Current | Proposed | Recommended hybrid |
|---|---|---|---|
| Lead quality | Good (verified numbers) but **competes with two others** | Unknown unless the number is verified | Verified, **exclusive** lead |
| Workflow | Accept, quote, mark booked | A real pipeline with notes, dates, final amount | The pipeline, with a short mobile-first form per status |
| Admin work | None | Must report truthfully; the customer will check | Same; accurate reporting becomes part of their profile quality |
| Concerns | May lose to cheaper rivals | May feel monitored; fears of lost income if bookings are counted | Make clear what is measured and why; no penalty for honest "Lost" |
| Contact data | Hidden until accept | Visible at once | Visible at once, audited |

### 5.3 The admin and owner
| | Current | Proposed | Recommended hybrid |
|---|---|---|---|
| Knows true bookings | No (creators' claim only) | **Yes** (two-sided proof) | Yes, with dispute handling |
| Control | Approve, verify, moderate | Plus assign, reassign, every inquiry, every history | Same, but alerts so the admin is not a bottleneck |
| Reports | Basic counts | Full dashboard, exports | Full dashboard on fixed definitions |
| Workload | Low | **High** (assigning, disputes, verifying) | Medium: automation first, human on exceptions |
| Future revenue | Unclear | Gives the evidence needed for a commission or subscription later | Same |

### 5.4 Security and compliance
- Same foundation both ways: security rules in the database, service key only on the server.
- **New risks in the proposal**: anonymous writes (needs bot protection and limits), customer phone numbers visible to many creators over time (needs audit and alerts), exports full of personal data, and customers who never created an account (so "delete my data" requests must be handled by phone or email, with identity checks).
- **India's data-protection law (DPDP Act)**: collect only what is needed, state the purpose, keep records for a stated time, honour deletion requests. "Permanent inquiry records" conflicts with deletion rights, so the design should **keep the business facts permanently (counts, amounts, statuses) but anonymise the person's name and phone after a retention period**, or on request. Needs a lawyer's confirmation (the blueprint already flags legal pages for review).

### 5.5 Operations and cost
- Current: low running cost (about USD 45 a month at launch per the blueprint), email-only, no external messaging.
- Proposed: adds a recurring **messaging cost** (WhatsApp conversations or SMS, per customer), more admin hours, and a business-verification effort. Cost per inquiry becomes a number you should budget for (not checked today).
- Hosting limits: our design already plans a daily-capable job runner; the follow-ups need only a daily job.

### 5.6 Build risk
- Current plan: M4a and M4b are the two largest remaining passes and are built around multi-recipient RFQ logic.
- Proposed plan: a **smaller core** (inquiry, assignment, statuses, history) with **a larger edge** (messaging, analytics, exports).
- Highest risks in the proposal: external messaging approvals (calendar risk, not code risk), and misleading analytics if the definitions are vague.

---

## 6. Scorecard (1 = weak, 5 = strong)

| Criterion | Current | Proposed (as written) | Recommended hybrid |
|---|---|---|---|
| Matches your stated goal (true booking counts, creator performance) | 2 | 4 | **5** |
| Customer convenience | 3 | 5 | 4 |
| Lead quality and spam resistance | 5 | 2 | **5** |
| Creator experience (workflow) | 3 | 4 | **5** |
| Creator fairness (not competing blind) | 2 | 5 | 5 |
| Admin control and visibility | 3 | 5 | **5** |
| Admin workload sustainability | 4 | 2 | 4 |
| Data security and privacy | 5 | 3 | 4 |
| Audit trail and history | 3 | 4 | **5** |
| Analytics and exports | 1 | 4 | **5** |
| Time and risk to launch | 3 | 3 | 3 |
| Running cost | 5 | 3 | 3 |
| Room to grow (payments, reviews, multi-quote later) | 4 | 3 | **5** |
| **Total (out of 65)** | **43** | **47** | **58** |

(These are my judgments to start a discussion, not measurements.)

---

## 7. What the proposed plan does not cover (add before finalising)

1. **A creator who never responds.** "New Inquiry" can sit forever. Needs reminders to the creator, an admin alert after a set time, and auto-reassign or a "no response" outcome.
2. **Unassigned inquiries** ("any creator", or the creator is suspended).
3. **Spam and fake inquiries** (see 4.1).
4. **Creators under-reporting**. If you later charge commission, a creator has a reason to hide a confirmed booking. The customer follow-ups are your defence; the design should make the customer-confirmed path as easy as the creator's.
5. **Amount disputes**, not only booking disputes.
6. **Reasons for Lost and Cancelled** (for learning, not only counting).
7. **Retention and deletion rules** for personal data (DPDP), and a way for a customer with no account to ask.
8. **Consent record** for the customer: what they agreed to, which creator receives the details, the time (we already have this design; keep it).
9. **Reschedules and multi-day events**, and one customer with several services.
10. **Admin accounts safety**: keep the existing fresh-code check and 12-hour sessions for admin, plus a limit on who may export.
11. **Notification to admin**: where (email, WhatsApp, in the dashboard) and how fast.
12. **Language**: customer messages in English now, Marathi and Hindi later (templates must be translatable).
13. **Backups and recovery** of the booking records, since they become your business ledger.

---

## 8. What we keep, change or rebuild

| Area | Keep | Change | Rebuild |
|---|---|---|---|
| Website, home, design | All of it | The wording around "book" vs "enquire" (decision 1) | - |
| Database foundation (profiles, roles, taxonomy, creators, portfolio, verification, audit, rate limits, jobs, consent, tracking tokens, public views) | Everything | Extend audit to the new tables | - |
| Enquiry tables (`enquiries`, `enquiry_recipients`, `quotes`, form definitions) | Form definitions; consent; tracking tokens; quote idea | `enquiries` loses the account requirement | The recipient model becomes an **assignment** model with history; add booking, verification, status history, notes, message outbox, report views |
| Sign-in and OTP | Creators and admin entirely; the OTP code for customers' one-time proof | Customer OTP no longer creates an account | - |
| Security tests | The access-matrix test approach | New permission rows for every new table | - |
| Milestone plan (M4a, M4b, M5a) | M3a, M3b as they are | M4a/M4b/M5a reshaped around the new model (creator pipeline, admin assignment, verification, reports) | - |
| Tests and docs | Most | `BLUEPRINT*.md`, `BRIEF.md`, the home-page booking preview text | - |

The existing 8 migrations are, to my knowledge, not yet deployed to any hosted project (only the local database exists), so we can add new migrations on top (clean history) or replace the unreleased enquiry migration (cleaner final schema). Both are safe at this stage; I would confirm that no hosted copy exists before choosing.

---

## 9. Decisions I need from you (my default in bold)

1. **Positioning.** *Answered by the owner on 2026-12-23: "Enquire".* The home page wording, How it works and the form have been changed back to enquiry wording. (Question was: "Enquire / Request a booking", or "Book"?)
2. **Customer number check.** *Answered by the owner on 2026-12-23: **off at launch**, built as a switch that can be turned on when SMS or WhatsApp sending is approved.* Launch protections instead: bot check, limits on repeat submissions, duplicate detection, a way for creators to flag a fake enquiry, and the customer-confirmation step as the real proof. (Question was: one-time code at submission with no account, or no check at all?)
3. **Who receives an inquiry.** *Answered by the owner on 2026-12-23: **direct to the chosen creator**.* The admin sees every enquiry, can reassign it, and handles enquiries that have no creator or whose creator is inactive (the system should alert the admin about those and about enquiries a creator has not touched). (Question was: direct, or admin assigns everything?)
4. **Multiple creators.** *Answered by the owner on 2026-12-23: **single creator**.* Each enquiry goes to one creator. The data design must still leave room for an optional "ask up to three creators" feature later. (Question was: single now, or three from day one?)
5. **Contact visibility.** *Answered by the owner on 2026-12-23: **visible to the assigned creator immediately, audited**.* Only the assigned creator sees it (access ends on reassignment); every opening of the details and every call or WhatsApp tap is recorded; the admin is alerted to unusual volumes. (Question was: immediately, or after the creator accepts?)
6. **Statuses.** *Answered by the owner on 2026-12-23: **yes, the nine plus the four additions**.* The nine: New Inquiry, Contacted, Meeting Scheduled, Quotation Sent, Negotiation, Booking Confirmed, Completed, Cancelled, Lost. The additions: (a) only allowed moves, enforced in the database; (b) required details at certain moves (Booking Confirmed needs a final amount and an event date; Cancelled and Lost need a short reason from a fixed list); (c) a system status "Unassigned"; (d) the customer's confirmation kept as its own separate field, not another status. (Question was: confirm the nine, plus these additions?)
7. **Booking confirmation message.** *Answered by the owner on 2026-12-23: **yes to both**.* The confirmation shows the creator, service, date and the final amount the creator reported, so the customer confirms those details (and the amount they confirm is stored separately from the creator's figure). A second, shorter check after the event date asks "was the service done?" and is what makes an enquiry Completed; it is also the natural moment for a later review request. (Question was: show amount, date and creator, plus a post-event check?)
8. **Messaging.** *Answered by the owner on 2026-12-23: **yes: launch with the website confirmation page, email and admin-assisted WhatsApp, and start the WhatsApp Business API and SMS paperwork now**.* The sending layer is built as a replaceable "message outbox" so each channel is a setting. What to start, and what I need from the owner, is in `docs/MESSAGING-PAPERWORK-CHECKLIST.md`. The enquiry form will need an explicit opt-in line for WhatsApp/SMS messages. (Question was: start with email + admin-assisted WhatsApp while completing the paperwork?)
9. **Analytics basis.** *Answered by the owner on 2026-12-24: **yes, use both**.* Booking volume and value are counted by the month the booking was confirmed (a closed month does not change except through disputes); conversion is measured by the month the enquiry arrived (cohort), with recent months marked "still maturing". Every chart states its basis in plain words. "Verified booking value" adds up only customer-confirmed bookings, with "reported but unverified" shown beside it. Event month is a possible later planning view, not a main report. IST month boundaries. (Question was: confirmation month for volume and enquiry month for conversion?)
10. **Data retention.** *Answered by the owner on 2026-12-24: **keep the business facts permanently, anonymise personal details later**.* Counts, amounts, statuses, dates and creator performance are kept; the person's name, phone and email are removed after a set period and on request. The exact period is for a lawyer to confirm (a starting guess of about 24 months after the enquiry is closed is mine, not legal advice). Needs a way for a customer without an account to ask for deletion, with an identity check. (Question was: keep business facts forever and anonymise personal details after a set period?)
11. **Admin team size and alert channel.** *Answered by the owner on 2026-12-24: **two admins, alerts by email**.* Both admins get the alerts by email (new enquiry with no creator, an enquiry untouched for a set time, a customer answering "No" to a confirmation, a creator opening an unusual number of contacts), and the admin dashboard lists the same items as a queue. Suggested addition: an "I'm on it" claim button so the two admins do not duplicate work. WhatsApp alerts can be added when that channel is approved. (Question was: how many admins, and which alert route?)
12. **Creator reporting rules.** *Answered by the owner on 2026-12-24: **reminders, admin alerts and a visible record, no penalties at launch**.* The creator gets reminders when an enquiry sits untouched (for example at 24 and 72 hours); after a longer silence both admins get an email and can reassign; the admin dashboard shows each creator's response rate and update speed. Nobody loses visibility on the site at launch; consequences (such as lower ranking) are decided later, once normal numbers are known. (Question was: reminders only, or visibility changes?)

**All 12 decisions are now answered (2026-12-24).** Next step, when the owner asks: write the proposed final architecture (database structure and implementation plan) for approval before any change to the database or the milestone plan.

---

## 10. What I have not checked (so you can weigh the report)

- Current prices and approval rules for the WhatsApp Business API, SMS DLT registration and any reseller. Needed before choosing a messaging route.
- Whether a daily or frequent scheduled job is available on the hosting plan at the time we build (the blueprint also flagged this as "to confirm").
- Legal requirements for storing, exporting and deleting customer data (DPDP Act and the new platform terms). A lawyer should confirm.
- Real-world response rates: any assumption that customers will answer the confirmation link is a guess until we measure it.
- The scorecard is judgment, not a measurement.

Nothing in the repository was changed to produce this report apart from adding this file in `docs/`.
