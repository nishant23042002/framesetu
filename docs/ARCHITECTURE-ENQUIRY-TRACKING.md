# FRAMESETU: architecture and implementation plan for enquiry tracking

**Status: APPROVED by the owner on 2026-12-24. This is now the design for everything about enquiries, assignment, status tracking, customer verification, messaging, reports and retention. It replaces the older enquiry design (up to three recipients, quotes, expiry) in `docs/BLUEPRINT.md` and `docs/BLUEPRINT-TECHNICAL.md`.**

**Build status: nothing from this document is built yet.** The database is unchanged and the passes E1 to E8 (section 11) start only when the owner says so. Open points O1 to O4 (section 14) are still to be answered; none blocks E1.

Built from: the owner's draft plan ("Final Inquiry and Booking Management System"), the 12 decisions answered on 2026-12-23 and 2026-12-24 (recorded in `docs/ENQUIRY-TRACKING-DECISIONS.md` and `BRIEF.md`), a review of the existing blueprint (`docs/BLUEPRINT*.md`), all 8 database migrations, the security tests and the app code, and `docs/MESSAGING-PAPERWORK-CHECKLIST.md`.

Words used: **enquiry** is the public and code word (the owner's plan says "inquiry"). A **creator** is a photographer, film maker, makeup artist or salon. **Customer contact** is the person who sent an enquiry; they have no account.

---

## 1. The decisions this design implements

| # | Decision (owner) | Where it shows up |
|---|---|---|
| 1 | Public wording is "Enquire" | All copy; home page already changed |
| 2 | Customer one-time code off at launch, built as a switch | 5.2, setting `otp_required` |
| 3 | An enquiry goes directly to the chosen creator; admin sees all, reassigns, handles unassigned | 3.3 (assignments), 6.2 |
| 4 | One creator per enquiry (leave room for "ask up to three" later) | 3.3 |
| 5 | Assigned creator sees contact details immediately; all views logged; admin alerted to unusual volume | 5.4 |
| 6 | Nine statuses + Unassigned, allowed moves, required details, separate customer confirmation | 4 |
| 7 | Confirmation message shows creator, service, date, amount; post-event check | 7.3, 7.4 |
| 8 | Website page + email + admin-assisted WhatsApp at launch; start WhatsApp/SMS paperwork | 7 |
| 9 | Volume by confirmation month; conversion by enquiry month | 8 |
| 10 | Keep business facts forever; anonymise personal details later | 9 |
| 11 | Two admins, alerts by email | 6.3 |
| 12 | Reminders, alerts, visible record, no penalties | 6.4, 8.3 |

Not building now (by decision): online payments, instant online booking, customer accounts or dashboards, asking several creators at once, reviews (designed for later).

---

## 2. Architecture at a glance

```
 CUSTOMER (no account)                 CREATOR (login)                 ADMIN x2 (login, fresh code)
 browse, enquire, answer links         own enquiries only              everything
        |                                     |                               |
        v                                     v                               v
 +-----------------------------  ONE WEBSITE (Next.js, server-rendered)  ------------------------------+
 |  public pages | enquiry form + status page | confirm/follow-up pages | creator area | admin area   |
 |  every private page: server checks the person's role first; every write goes to the database        |
 +----------------------------------------------+------------------------------------------------------+
                                                |
                  +-----------------------------v------------------------------+
                  |  ONE DATABASE (Postgres on Supabase, Mumbai)                |
                  |  row-level security  +  guarded functions for every write   |
                  |  + append-only history tables  + state machine in triggers  |
                  +-------+---------------------------+------------------+------+
                          |                           |                  |
                 reports (SQL views)        message outbox + jobs     audit + access logs
                          |                           |
                  CSV / Excel export         scheduler (cron) --> email now; WhatsApp / SMS later
```

Seven building blocks (each is a clear piece of the database and a clear piece of the app):

1. **Intake.** The public enquiry form, spam protection, duplicate control, consent, the enquiry ID and a private status page.
2. **Assignment.** Who owns an enquiry now, and the full history of who owned it.
3. **Workflow.** Statuses, notes, quotations, the booking record, every change recorded.
4. **Verification.** The customer's separate confirmation, disputes and the after-event check.
5. **Messaging.** One outbox, replaceable channels, follow-ups and reminders on a schedule.
6. **Operations.** Admin queue and alerts, creator reminders, contact-access monitoring.
7. **Reporting and privacy.** Fixed report definitions, exports, retention and deletion.

The existing foundation stays: accounts, roles, creators, portfolio, taxonomy, locations, consent texts, audit log, rate limits, jobs, public views, sign-in for creators and admins.

---

## 3. Data model

Conventions (unchanged): UUID ids, `timestamptz` times, money in paise plus a currency code, plain SQL migrations, row-level security on every table, fixed `search_path` on every function. Month boundaries in reports use `Asia/Kolkata`.

### 3.1 What happens to existing tables

| Existing table | Decision |
|---|---|
| `profiles`, `user_roles`, `app_settings`, `audit_log`, `rate_limits`, `otp_issues`, `jobs`, `dev_outbox`, `daily_counts`, taxonomy tables, `creators` and all creator, portfolio, verification and report tables, `consent_texts` | **Keep as they are** |
| `consent_records` | **Change**: the signer may be a customer contact, not only an account (add `customer_contact_id`, make `user_id` optional, require exactly one of them) |
| `enquiry_form_definitions` | **Keep** (renamed to match the new vocabulary only if desired). Versioned form fields remain the way to add a category-specific question |
| `enquiries` | **Replace**: no account required, public ID, assignment, status, review state, retention fields |
| `enquiry_recipients` | **Replace** by `enquiry_assignments` (one active creator at a time, with history) |
| `quotes` | **Replace** by `quotations` (versions, no creator-acceptance rule, optional validity) |
| `tracking_tokens` | **Replace** by hashed access tokens with expiry on the enquiry and on each verification |
| `notifications` | **Replace** by `message_outbox` (channels: email, WhatsApp, SMS, in-app) |
| Creator inbox view (`creator_inbox`) | **Replace** by `creator_enquiries` (see 5.3) |
| Blueprint "phase 2" reviews | Stay deferred; the booking record and post-event check are designed to feed them later |

The eight existing migrations are, to my knowledge, not deployed to any hosted project. If that is confirmed, the cleanest result is to **rewrite the enquiry migration** (file 5 and the enquiry parts of 6 to 8) and add the new migrations after it, so the final schema has no dead tables. From the first real deployment on, **only forward migrations** are allowed.

### 3.2 New tables, intake

**`customer_contacts`** (a person who enquired; not an account)

| Column | Notes |
|---|---|
| `id` | uuid |
| `phone_e164` | normalised, nullable after anonymisation; indexed |
| `phone_verified_at` | stays empty while the code check is off |
| `first_name`, `full_name`, `email`, `whatsapp_e164` | private |
| `whatsapp_opt_in_at`, `sms_opt_in_at`, `opted_out_at` | messaging permission (see 7.5) |
| `created_at`, `anonymised_at` | retention (see 9) |

One row per phone number. A returning customer reuses the row, which also makes repeat-customer counts possible while the number is held.

**`enquiries`**

| Column | Notes |
|---|---|
| `id`, `public_id` | `public_id` is a readable sequential code such as `FS-2612-0042` (year, month in IST, number; the number gets longer automatically past 9999 in a month). Unique |
| `access_token_hash`, `access_token_expires_at` | secret link to the customer's status page (the link carries the secret; only its hash is stored) |
| `customer_contact_id` | who asked |
| `service_id`, `category_id`, `occasion_id`, `style_id` | what they asked for |
| `event_date`, `event_location_id` or `event_location_text` | when and where |
| `budget_band_id` or `budget_min_minor`, `budget_max_minor` | budget (see open point O1) |
| `requirements` | free text, length-limited |
| `answers`, `form_definition_id`, `form_version` | the category-specific answers, as asked |
| `consent_id` | the consent they gave (sharing with the creator, messaging opt-in) |
| `status` | the current status (see 4); changed only by the guarded function |
| `current_assignment_id` | the creator who owns it now (null while Unassigned) |
| `review_state` | `ok`, `held` (looks like spam, waiting for an admin), `rejected_spam` |
| `duplicate_of_enquiry_id` | set when it repeats an earlier one |
| `created_at`, `first_contact_at`, `last_activity_at`, `closed_at`, `closed_reason_code` | timing for reports and alerts |
| `source` | `website` (later `admin_entry`) |
| `anonymised_at` | retention |

Indexes: by creator and status, by `status` and `last_activity_at` (for alerts), by month, by phone, by `public_id`.

### 3.3 New tables, assignment and workflow

**`enquiry_assignments`** (one active row per enquiry, the rest is history)

`id`, `enquiry_id`, `creator_id`, `assigned_at`, `assigned_by_type` (`customer_choice`, `admin`, `system`), `assigned_by` (user or null), `reason_code`, `ended_at`, `ended_reason`. A unique partial index guarantees **only one active assignment per enquiry**. Because one creator holds an enquiry at a time, "ask up to three creators" can be added later by allowing several active rows in a separate "group" table, without changing this one.

**`enquiry_status_events`** (append-only: update and delete blocked for every role, like the audit log)

`id`, `enquiry_id`, `assignment_id`, `from_status`, `to_status`, `actor_type` (`creator`, `admin`, `system`, `customer`), `actor_id`, `reason_code`, `note`, `at`, `data` (for example the amount and date that came with the change). This is the "date and time of every status change" and the "creator update history" the plan asks for.

**`enquiry_notes`** (append-only; a correction is a new note)

`id`, `enquiry_id`, `assignment_id`, `author_id`, `author_role`, `visibility` (`creator_and_admin` or `admin_only`), `body`, `created_at`. These are the creator's "remarks".

**`quotations`**

`id`, `enquiry_id`, `assignment_id`, `version`, `amount_minor`, `currency`, `inclusions` (jsonb), `message`, `valid_until` (optional), `created_by`, `created_at`. Each revision is a new version; none is edited.

**`bookings`** (created when the creator reports **Booking Confirmed**)

`id`, `enquiry_id` (unique: one booking per enquiry), `creator_id`, `service_id`, `final_amount_minor`, `currency`, `event_date`, `reported_at`, `reported_by`, `completed_at`, `cancelled_at`, `cancel_reason_code`, `verification_state` (derived and cached, see 3.4). A booking is its own record on purpose: reports count bookings, not enquiries.

**`booking_revisions`** (append-only): every later change to the amount or the date, with who, when and why. If something changes after the customer has confirmed, the booking is flagged **changed after verification** and the customer is asked again.

**`contact_access_log`** (append-only)

`id`, `enquiry_id`, `creator_id`, `actor_id`, `action` (`opened_details`, `tapped_call`, `tapped_whatsapp`), `at`, `ip_hash`. This is what makes decision 5 safe (see 5.4).

### 3.4 New tables, verification

**`booking_verifications`**

`id`, `booking_id`, `kind` (`booking_confirmation`, `post_event`), `token_hash`, `token_expires_at`, `channel` used, `sent_at`, `reminder_count`, `responded_at`, `response` (`yes`, `no`, `unsure`), `confirmed_amount_minor`, `confirmed_event_date`, `customer_comment`, `response_ip_hash`, `status`.

**`disputes`**

`id`, `booking_id`, `opened_from_verification_id`, `reason` (`customer_said_no`, `amount_differs`, `date_differs`, `not_done`), `status` (`open`, `resolved_booking_valid`, `resolved_booking_void`), `opened_at`, `resolved_by`, `resolved_at`, `resolution_note`.

**`admin_verifications`**: when an admin phones the customer instead (decision: admin can verify manually): `id`, `booking_id`, `method` (`phone_call`, `whatsapp_chat`), `outcome` (`confirmed`, `denied`, `unreachable`), `note`, `by`, `at`.

**Verification state** (a derived value, one of): `not_asked`, `awaiting` (asked, still inside the answer window), `customer_confirmed`, `customer_confirmed_amount_differs`, `customer_denied` (a dispute is open), `no_response` (window passed, nothing said), `resolved_by_admin`. The **creator's report and the customer's answer live in different tables** and never overwrite each other.

**`enquiry_customer_feedback`** (the follow-ups): `id`, `enquiry_id`, `kind` (`followup_2d`, `followup_7d`, `followup_15d`), `answer` (`in_touch`, `not_contacted_yet`, `booked`, `no_longer_needed`), `at`. "Not contacted yet" raises an alert (see 6.3). Silence is recorded as silence, never as a booking.

### 3.5 New tables, messaging, operations, privacy

**`message_templates`**: `key`, `channel`, `language`, `body`, `provider_template_id`, `approval_status`, `active`.

**`message_outbox`**: `id`, `enquiry_id` / `booking_id` / `recipient_user_id` / `recipient_contact_id`, `channel`, `template_key`, `variables` (jsonb), `scheduled_for`, `status` (`queued`, `needs_manual`, `sending`, `sent`, `delivered`, `failed`, `cancelled`), `attempts`, `provider_message_id`, `error`, `dedupe_key` (unique, so a message is never sent twice), `created_at`, `sent_at`. `needs_manual` is the **admin-assisted WhatsApp** state (see 7.2).

**`provider_events`**: raw delivery receipts and replies from a provider (WhatsApp and email), kept to debug and to honour "stop" replies.

**`admin_alerts`**: `id`, `kind` (`no_creator`, `untouched`, `customer_not_contacted`, `customer_denied`, `unusual_contact_views`, `held_for_review`, `delivery_failed`, `deletion_request`, `verification_overdue`), `enquiry_id`, `creator_id`, `severity`, `status` (`open`, `claimed`, `resolved`), `claimed_by`, `created_at`, `resolved_at`, `note`. This is the dashboard queue, and each alert also produces an email to both admins.

**`deletion_requests`**: `id`, `contact_id` or contact details given, `received_via`, `identity_check` (`pending`, `passed`, `failed`), `received_at`, `completed_at`, `handled_by`.

**`app_settings` (new keys)**: `otp_required` (already exists; **set to false at launch**), `followup_days` (`[2, 7, 15]`), `creator_reminder_hours` (`[24, 72]`), `admin_alert_untouched_hours` (96), `stale_reminder_days` (7), `admin_alert_stale_days` (14), `contact_views_per_day_alert`, `verification_window_days`, `verification_reminder_days`, `anonymise_after_months` (starting guess 24, lawyer to confirm), `duplicate_window_days` (exists), `daily_enquiry_cap` (exists), `quiet_hours` (9:00 to 20:00 IST sending window), `max_followups_per_enquiry` (3). Every threshold in this plan is a setting, not a code change.

### 3.6 Reason codes (short fixed lists, editable by an admin)

- **Lost:** `price`, `chose_someone_else`, `no_reply_from_customer`, `date_unavailable`, `service_not_offered`, `fake_or_wrong_number`, `customer_no_longer_needs`, `other`.
- **Cancelled** (a confirmed booking that did not go ahead): `customer_cancelled`, `creator_cancelled`, `date_changed_and_lost`, `disputed`, `other`.
- **Reassign:** `creator_unavailable`, `creator_not_responding`, `customer_request`, `better_match`, `other`.

---

## 4. Statuses and the allowed moves

Statuses (stored as an enum): **Unassigned** (system), **New enquiry**, **Contacted**, **Meeting scheduled**, **Quotation sent**, **Negotiation**, **Booking confirmed**, **Completed**, **Cancelled**, **Lost**.

| From | Allowed to | Who | Needs |
|---|---|---|---|
| (created) | New enquiry, or Unassigned if no creator | System | |
| Unassigned | New enquiry (on assignment) | Admin or system | an active creator |
| New enquiry | Contacted, Lost | Creator, Admin | Lost needs a reason |
| Contacted | Meeting scheduled, Quotation sent, Negotiation, Booking confirmed, Lost | Creator, Admin | |
| Meeting scheduled | Quotation sent, Negotiation, Booking confirmed, Lost | Creator, Admin | |
| Quotation sent | Negotiation, Booking confirmed, Quotation sent (revised quote, new version), Lost | Creator, Admin | a quotation row |
| Negotiation | Quotation sent, Booking confirmed, Lost | Creator, Admin | |
| **Booking confirmed** | Completed, Cancelled | Creator, Admin, Customer (post-event check, see 7.4) | to enter: **final amount and event date** |
| Completed | (end) | | |
| Cancelled | (end) | | needs a reason |
| Lost | (end), Contacted only through an admin reopen | Admin | note |

Rules:
- **Reassignment** keeps the status; the new creator sees the full history.
- **Skipping** (for example Contacted straight to Booking confirmed) is allowed, because many customers decide on the first call. Jumping from New enquiry to Booking confirmed is not, so "contacted" is always recorded.
- **An admin can correct a status** with a required note; it is logged as an override.
- These rules are enforced **in the database** by one guarded function and a trigger (so even a bug in the app, or a direct call, cannot skip them).
- **Lost** means "never became a booking". **Cancelled** means "was a confirmed booking that did not happen".
- The customer never sees the pipeline names. Their status page uses plain words (3 steps: "Received", "With [creator]", and, only after they confirmed it themselves, "Booking confirmed").

---

## 5. Access control and security

### 5.1 Roles

| Person | How they get in | What they can do |
|---|---|---|
| Visitor and customer | Nobody signs in | Browse; submit an enquiry through the server; open their private status link; answer verification and follow-up links |
| Creator | Mobile code or email sign-in (existing) | Only their own current enquiries and their own history |
| Admin (x2) | Sign-in plus a fresh code for sensitive actions, 12-hour session (existing) | Everything, all logged |
| Moderator, verifier | Existing roles, held by the admins at launch | Unchanged |
| Server (service key) | Only on the server | Intake, scheduler, token pages, exports. Never in the browser |

### 5.2 Intake without an account (and the code switch)

1. The form posts to a **server action**, not straight to the database. Public users hold **no insert rights** on enquiry tables at all.
2. The server checks: bot challenge, a hidden field, input rules (same rules as the browser), **rate limits** (per network address and per phone number, using the existing database function), and the **duplicate rule** (same normalised phone + same creator + same service inside 7 days: no new enquiry; the customer is told it is already with the creator, and their new message is added as a note).
3. If `otp_required` is **on**, the server first sends a code and checks it, then continues. At launch it is **off**. The code path exists and is tested, so turning it on is a settings change.
4. A suspicious enquiry (links in the text, many from one address, a number that failed checks) is created as `review_state = held`: **creators do not see it**; an admin gets an alert and releases or rejects it.
5. A guarded database function creates the customer contact, the enquiry (with its public ID), the consent record, the first assignment and the first status event **in one transaction**, then queues the messages.
6. The customer sees a confirmation with the enquiry ID and the private status link.

### 5.3 What each role can read and write (the database rules)

Principle: **tables are closed; people use views for reading and guarded functions for writing.**

| Data | Visitor | Creator | Admin |
|---|---|---|---|
| `enquiries`, `customer_contacts`, assignments, events, notes, quotations, bookings | none | **no direct table access.** Reads through `creator_enquiries` (below) | read all |
| `creator_enquiries` view | none | rows where the active assignment is theirs (plus their own ended assignments, **without** contact details). First name and area in lists; full contact only through the reveal function | all |
| Writes (status change, note, quotation, booking details) | none | only through guarded functions that check "this enquiry is assigned to me" and the allowed moves | through the same functions (plus assign, reassign, resolve dispute, release held) |
| `contact_access_log`, events, notes, revisions | none | none | read |
| `message_outbox`, `provider_events`, templates | none | none | read; templates editable |
| Reports | none | their own numbers only (through a limited view) | all |
| Delete | **nobody** (no delete rights granted on any enquiry table for any role) | | |

The guarded functions are the heart of it: `submit_enquiry`, `assign_enquiry`, `reassign_enquiry`, `change_status`, `add_note`, `save_quotation`, `report_booking`, `revise_booking`, `reveal_contact`, `log_contact_action`, `record_customer_response`, `open_dispute`, `resolve_dispute`, `record_admin_verification`, `release_held_enquiry`, `claim_alert`, `request_deletion`, `anonymise_enquiry`. Each is `security definer`, closed to the public roles unless granted on purpose, writes its history rows and the audit log in the same transaction, and has a test.

### 5.4 Contact details and their audit (decision 5)

- Lists show **first name, service, date, town** only.
- Opening an enquiry calls `reveal_contact`: it checks the caller is the active creator, **writes `contact_access_log`**, and returns the name, phone and WhatsApp number. Tapping Call or WhatsApp writes another row.
- After a **reassignment** the old creator keeps their own notes and history but loses the contact details immediately.
- The scheduler counts openings per creator per day. Above the `contact_views_per_day_alert` setting, an alert goes to both admins. (A fixed number is a starting point, to be tuned with real use.)
- Creators cannot export or bulk-download customer contacts.

### 5.5 Customer links

- One **long random secret** per link, only its **hash** stored, an **expiry**, no personal data in the address, `noindex`, no referrer, rate-limited by address, constant-time comparison.
- The status page shows the enquiry ID, the creator's name, the date and plain-word progress. The verification page shows the creator, service, date and amount and two buttons.
- A response can be changed for a short time (so a mis-tap is fixable), and every version is stored.
- A link is for one enquiry or booking only and gives no way to see anything else.

### 5.6 Admin safety

- Existing: admin sessions last 12 hours, sensitive actions need a fresh code (built in M1b as `requireFresh`).
- New: **exports** and **assigning or releasing** need a fresh code; exports are logged with the filters used; an export with contact details is a separate, clearly labelled option; downloaded files get short-lived links.
- Every admin write is recorded in `audit_log` (existing mechanism, extended to the new tables). Reads of customer contact details by admins are logged too.

### 5.7 Other protections

Content security policy and secure cookies (existing plan), parameter checking with one set of rules shared by browser and server, no personal data in application logs, secrets only in server settings, the privileged key never in the browser, demo data refused in production (existing).

---

## 6. Workflows, screens and alerts

### 6.1 Creator workspace (`/creator/enquiries`)

- **Queues** (tabs): New, Active, Needs my update (stale), Closed.
- **List card:** service, event date, town, first name, status chip, "last updated", "replies due".
- **Detail:** all enquiry details; the contact block (call, WhatsApp buttons); a **status panel** that shows only the allowed next moves and asks for the required details (amount and date for Booking confirmed, a reason for Lost or Cancelled); notes; quotations with versions; the booking card with the customer's verification state shown in plain words; the full timeline.
- **My numbers:** the creator's own response time, enquiries, bookings and conversion (so the "visible record" is also visible to them).
- Creators cannot delete, edit history, see other creators' enquiries, or change the customer's own words.

### 6.2 Admin operations (`/admin/...`)

- **Queue (home):** Unassigned and held enquiries, untouched enquiries, disputes, "customer says not contacted", delivery failures, unusual contact viewing, verification overdue, deletion requests. Each item has **"I'm on it"** (claim) so the two admins do not duplicate work.
- **All enquiries:** table with filters (date, status, creator, category, town, verification state), search by enquiry ID or phone.
- **Enquiry page:** one timeline merging status events, notes, quotations, messages, contact views and admin actions; buttons to assign, reassign (with reason), release a held enquiry, resolve a dispute, record a manual verification.
- **Creators:** existing approval, verification and suspension screens (planned pass M5a) plus per-creator performance.
- **Reports, exports, settings, audit log, deletion requests.**

### 6.3 Alerts (all thresholds are settings)

| Alert | Raised when | Goes to |
|---|---|---|
| No creator | An enquiry is Unassigned, or its creator is suspended | Both admins by email, queue |
| Untouched | New enquiry still untouched after the admin threshold (starting 96 hours) | Both admins |
| Stale | An active enquiry not updated for the stale threshold (starting 14 days) | Both admins |
| Customer not contacted | A follow-up answer "not contacted yet" | Both admins, plus a nudge to the creator |
| Customer says No | A booking confirmation answered No | Both admins (a dispute opens) |
| Unusual contact viewing | A creator opens more contacts in a day than the threshold | Both admins |
| Held for review | Intake flagged an enquiry | Both admins |
| Delivery failed | A message could not be delivered after retries | Both admins |
| Deletion request | A customer asks for removal | Both admins |

### 6.4 Creator reminders (decision 12: reminders, no penalties)

New enquiry untouched: reminder to the creator at 24 and 72 hours; active enquiry without an update: reminder at 7 days. Reminders go by email now and by WhatsApp or the creator's phone later. Nothing changes a creator's visibility on the site at launch. The admin dashboard shows response rate and update speed for every creator; consequences are a later decision.

---

## 7. Messaging and verification

### 7.1 Design

- **One outbox.** Anything that must be sent becomes a row in `message_outbox` with a channel, a template, variables and a time. Nothing sends directly from a screen.
- **Channels are replaceable adapters** behind one interface: `email` (live), `whatsapp` and `sms` (adapters written when the paperwork is approved), `manual_whatsapp` (live, below), `in_app`.
- **Channel choice** per message: WhatsApp if the customer opted in and the adapter is live; else email if given; else **manual WhatsApp**.
- **Safe by design:** a unique `dedupe_key` per message, retries with backoff, a re-check of the enquiry's state **at send time** (so a follow-up never goes out after the customer has booked or opted out), a sending window (9:00 to 20:00 IST), a maximum of three follow-ups, and an immediate stop on "stop" replies.

### 7.2 Admin-assisted WhatsApp (live at launch)

For messages the system cannot send by itself yet, the outbox row becomes `needs_manual`. It appears in the admin queue with the customer's name, the finished message text and an **"Open in WhatsApp"** button (a link that opens the admin's own WhatsApp with the text ready). After sending, the admin taps "Sent" and the row is marked and logged. It is manual, but it works from day one and uses exactly the same templates as the automatic channel will.

### 7.3 Booking confirmation (decision 7)

1. The creator moves an enquiry to **Booking confirmed** with the final amount and event date. A `bookings` row and a `booking_verifications` row (kind `booking_confirmation`) are created, and the message is queued at once.
2. The customer opens the link and sees: creator, service, date, **amount**, and **Yes, this is correct / No, it is not / The details are different (enter amount or date)**.
3. The answer is saved in the verification row, never in the booking row.
4. **No answer:** reminders after 2 and 5 days (inside the sending rules), then the state becomes `no_response`. The booking is shown to the admin as **Awaiting verification**, never as verified. The admin may verify by phone and record it.
5. **"No" or "different":** a dispute opens, both admins are alerted, the creator is told neutrally that the customer asked for a check. The admin resolves it as booking valid or booking void (which moves the enquiry to Lost or Cancelled with reason "disputed").

### 7.4 After the event (decision 7)

The day after the event date, the customer gets a short "Was the service done?" check. **Yes** completes the booking (source: customer; the creator can also complete it themselves); **No** or **rescheduled** raises an alert; **no answer** changes nothing. This check is also the natural place to ask for a review in a later phase.

### 7.5 Follow-ups (your plan section 5)

At day 2, 7 and 15 after the enquiry, the customer is asked whether they got in touch and, if they did, whether they booked. Stops: when the enquiry reaches Booking confirmed or any end status, when the customer answers "no longer needed", on opt-out, or after three messages. **A non-answer is never treated as a booking.**

### 7.6 Permission to message

The enquiry form shows a clear, **unticked** line for WhatsApp and SMS messages about this enquiry and records it (consent record, text version, time). Email, when given, is covered by the enquiry consent. No message goes out on a channel the customer did not allow. WhatsApp also requires approved templates (see `messaging-paperwork-checklist.md`); until the adapter is live those messages use the manual route.

### 7.7 The scheduler

One protected route, called by the hosting platform's scheduled-job feature (hourly is enough; the job design is already "safe to run twice"). Each run: sends due outbox rows, creates reminder and follow-up rows, raises alerts, expires verification windows, applies retention. Work is claimed in small batches so two runs never take the same row. If the plan's scheduler limits turn out to be daily-only, everything still works (the shortest delays in the plan are 24 hours); this is to be confirmed when we build it.

---

## 8. Reporting and analytics

### 8.1 Where the numbers come from

Fixed **database views** in a separate `reporting` area, so every screen and every export uses the same definitions. They are readable only by admins, through the server. IST months. At the expected volume (about 50 creators, thousands of enquiries a month) plain views are fast enough; summary tables can be added later without changing the screens.

### 8.2 The metrics (decision 9: volume by confirmation month, conversion by enquiry month)

| Metric | Definition |
|---|---|
| Total enquiries received | Enquiries created in the period, **excluding** held-and-rejected spam and marked duplicates (the gross number is shown beside it) |
| Pending enquiries | Right now: status New, Contacted, Meeting scheduled, Quotation sent or Negotiation (and, separately, Unassigned) |
| Confirmed bookings | Bookings **reported** by creators, grouped by **confirmation month** |
| Customer-verified bookings | Those among them with verification state `customer_confirmed` (or resolved by admin as valid) |
| Completed bookings | Those completed so far (shown by confirmation month, and also by completion month) |
| Cancelled bookings | Confirmed bookings later cancelled (shown in the month of cancellation, with the original confirmation month available) |
| Lost enquiries | Enquiries that reached Lost, in the month they were lost, with reasons |
| **Total verified booking value** | Sum of the amount where the customer confirmed it. If the customer's amount differs, the booking is excluded and shown as "amount differs" until an admin resolves it |
| Reported but unverified value | Shown **beside** the verified value, never merged into it |
| Conversion | Of the enquiries that **arrived** in a month, the share that became bookings, and the share verified; recent months are marked **still maturing** |
| Creator-wise performance | Enquiries received, median time to first contact, contact rate, conversion, bookings, verified share, lost reasons, update freshness |
| Category-wise bookings | Bookings and value by category and service |
| Monthly and yearly | Every metric above for any month or year |

Filters on every report: date range, category, creator, town, status, verification state. Every chart states its basis in plain words ("by confirmation month").

### 8.3 Visible record for creators and admin

The creator-wise table doubles as decision 12's "visible record". Creators see their own row only.

### 8.4 Export

CSV and Excel (`.xlsx`), generated on the server from the same views, with the filters applied. Two flavours: **without personal contact details** (default) and **with** (admin only, fresh code, logged, short-lived download). Large exports stream, so memory stays small.

---

## 9. Privacy, retention and records

- **Permanent business record:** counts, amounts, dates, statuses, reasons, creator, category, town (area level), verification outcome.
- **Personal data:** the customer's name, phone, email and WhatsApp number, and free text that may contain them.
- **Anonymisation job:** after `anonymise_after_months` from the enquiry's close (starting guess 24, **to be set with a lawyer**) the job removes name, phone, email and WhatsApp from the contact and clears free-text fields, keeps the facts, and writes an audit entry. Reports are unaffected. Open enquiries and bookings that are not yet completed are never anonymised.
- **On request:** `deletion_requests` handled by an admin after an identity check (the customer proves they hold the phone: a code or a reply from that number). The same function anonymises immediately.
- **Notice and consent:** at the form, a short notice (what is collected, why, who sees it, how long, how to ask for removal) and the recorded consent. Texts are versioned (existing mechanism).
- **No deletes by creators or by anyone through the app.** Corrections are new rows; the audit log and history tables cannot be changed.
- Items to confirm with a lawyer: the retention period, the notice wording, what to do with the contact details a creator already holds, breach-reporting duties, and whether keeping a hashed phone number for repeat-customer analytics after anonymisation is acceptable (the default here: not kept).

---

## 10. Operations, quality and delivery

**Performance and size.** Plain Postgres with the indexes named in 3.2 comfortably handles the expected volume. Lists are paginated; the creator list reads only their own rows through an index on the active assignment.

**Reliability.** Every multi-row change happens in one transaction; status changes lock the enquiry row so two people cannot move it at once; all jobs are idempotent; the outbox retries and alerts on repeated failure. Backups: use the hosting plan's daily backups, add point-in-time recovery if the plan allows, and **test a restore** before launch. Because the booking records become the business ledger, also plan a scheduled export of the non-personal facts.

**Monitoring.** A health check for the scheduler, an alert if the outbox backlog grows or deliveries fail, an alert if no enquiry arrives for an unusual time during working days, error tracking if the owner approves one.

**Testing (before anything is switched on).**
- **Database tests (pgTAP):** extend the existing permission matrix to every new table, function and view, for visitor, creator A, creator B, admin and the server: A cannot read B's enquiry, nobody can delete or edit history, a creator loses contact access after reassignment, a creator cannot call the service-only functions, token pages cannot be used across enquiries, anonymisation removes exactly the personal fields.
- **State machine tests:** every allowed and every refused move, required details, reason codes, overrides.
- **Unit tests:** form rules, duplicate rule, the follow-up scheduler (stop conditions, quiet hours, caps), report definitions with known data, retention.
- **End to end:** enquire as a visitor, creator updates through every status, booking verification yes, no, differs and silence, admin reassign, dispute, export, deletion request, in phone and desktop sizes; accessibility checks on every new screen; link and robots checks.
- **Security checks:** guess-resistance of IDs and tokens, rate limits, injection and over-posting attempts, permission bypass attempts through direct API calls.

**Documents to update on approval:** `docs/BLUEPRINT.md` and `BLUEPRINT-TECHNICAL.md` (sections on the data model, enquiry flow, inbox, admin), `BRIEF.md`, `PLACEHOLDERS.md`.

---

## 11. Implementation plan (replaces the old M4a, M4b and M5a; M1a to M3b stay)

Sizes are relative (S, M, L). No calendar dates. Every pass ends with: what changed, how to try it, a checklist for phone and laptop, tests run, known issues. Nothing is built before approval.

| Pass | Name | Size | What it contains | Needs first |
|---|---|---|---|---|
| **E1** | Enquiry core (database only) | L | New and changed tables, guarded functions, state machine, append-only history, access views, settings, seed reason codes and templates, the extended permission and state tests. No screens | Approval of this document |
| **E2** | Customer intake | M | Enquire entry from creator pages and cards; adaptive form from form definitions; server-side intake with spam protection, rate limits, duplicate rule, consent; the code switch (built, off); confirmation page and private status page | E1; creator profile pages (M2b) |
| **E3** | Creator workspace | L | Queues, enquiry detail, contact reveal with logging, status panel with required details, notes, quotations, booking details, creator reminders by email, "my numbers" | E1; creator accounts (M3a) |
| **E4** | Admin operations | L | Queue with claim, all-enquiries table, enquiry timeline, assign and reassign, held enquiries, alerts and alert emails, creator performance table. Shares the admin shell with the approvals work (M5a) | E1, E3 |
| **E5** | Messaging and verification | L | Outbox and scheduler; email channel; manual WhatsApp queue; templates; booking confirmation pages and reminders; disputes and manual verification; follow-ups at 2, 7 and 15 days; after-event check; opt-in handling | E1, E3, E4; a sending domain for email |
| **E6** | Reports, export and retention | M | Report views and the dashboard with all filters; CSV and Excel exports (with and without contact details); anonymisation job; deletion requests | E1 to E5 |
| **E7** | Hardening and launch | M | Security review and the attack tests above; load check; backups and a restore test; legal and notice pages (with the lawyer); accessibility and speed pass; production checklist and the demo-data purge. Merges with the old M5b | everything |
| **E8** | WhatsApp and SMS adapters | S to M each | One adapter per channel when its paperwork is approved: send, delivery receipts, opt-out replies; switch the setting on; the code check can then be turned on if wanted | Paperwork from `messaging-paperwork-checklist.md` |

**Order I recommend:** E1 can start immediately (it needs no screens and does not wait for the other passes), then M2b, M3a, M3b in parallel with E2 to E4, then E5, E6, E7. E8 happens whenever the paperwork finishes; launch does not wait for it.

**What changes in the existing plan.** M4a and M4b (shortlist-and-send with up to three recipients, quotes, expiry) are replaced by E1 to E3. M5a (admin) keeps approvals, verification, taxonomy and settings, and shares its admin shell with E4. M5b (launch) merges with E7. The browser shortlist and compare page remain as browsing aids.

---

## 12. Traceability: the owner's plan against this design

| Owner's plan | Covered by |
|---|---|
| 1. Customer section, no login, inquiry ID, saved details, success message, admin notified | 3.2, 5.2, 6.3, 7 (alerts), E2 |
| 2. Creator dashboard, only assigned inquiries, contact, update status, quotation, final amount, date, remarks, nine statuses, no delete | 3.3, 4, 5.3, 5.4, 6.1, E3 |
| 3. Admin dashboard: view all, assign, reassign, creator-wise records, track statuses, confirmed and completed bookings, final amounts, pending/lost/cancelled, verify with customers, creator activity and history, manage creators | 3.3, 6.2, 7.3, 8, E4 |
| 4. Customer booking verification: link, yes/no, stored, "Awaiting Verification", admin reviews disputes, stored separately | 3.4, 7.3, 7.4, E5 |
| 5. Automatic follow-ups at 2, 7, 15 days, no non-response treated as confirmation | 3.4, 7.5, E5 |
| 6. Monthly business analytics with all eleven items and filters | 8, E6 |
| 7. Database and records: unique ID, permanent records, timestamps, creator history, verification history, no creator deletes, export, duplicates, protect contacts | 3, 5, 8.4, 9 |
| 8. Access control: three levels, database-level role security | 5.1 to 5.3, tests in 10 |
| 9. Business model: inquiry-based, no payments, track real bookings | 1, 3.3 (bookings), 8 |

---

## 13. Risks and how this design handles them

| Risk | Handling |
|---|---|
| Fake or wrong numbers (code check off) | Bot check, rate limits, duplicates, held review, "report fake" by creators, customer follow-ups; the code switch can be turned on later |
| Creators do not update statuses | Reminders, admin alerts, visible record, stale alerts (no penalties at launch) |
| Creators under-report bookings | Follow-ups ask the customer directly; verification is customer-side |
| Customers do not answer links | Verification state stays honest (`awaiting`, `no_response`); admin can verify by phone; reports show verified and unverified separately |
| Misuse of contact details | Logged access, volume alerts, access ends on reassignment, no exports for creators |
| Messaging approvals take weeks | Manual WhatsApp and email work from day one; adapters plug in later |
| Admin overload (two admins) | Claim button, alert thresholds as settings, defaults that need no admin action when a creator is active |
| Reports that mislead | One set of defined views, basis stated on every chart, "still maturing" markers |
| Privacy law | Minimal collection, notice and consent, anonymisation and deletion route, lawyer review (open items in 9) |
| Plan size | Eight small passes with their own checks; E1 and E8 are independent of the screens |

---

## 14. Open points for the owner (small, none blocks approval)

- **O1. Budget.** The budget bands in the database are drafts that are hidden from visitors in production until the client confirms real ranges. For the enquiry form, choose: use confirmed bands, or let the customer type a rough amount or range (my suggestion: bands once confirmed, otherwise a simple range).
- **O2. Completed counting.** "Completed bookings" can be shown by confirmation month (consistent with the owner's rule) and also by completion month. This design shows both. Confirm that is wanted.
- **O3. Customer status page.** This design shows three plain steps and no pipeline names. Confirm that is wanted.
- **O4. Offline enquiries.** Customers who phone or message an admin or creator directly are not counted unless someone enters them. Option: an admin-only "add an enquiry" form (source `admin_entry`). Not in the first build unless you want it.
- **O5. Email sending domain.** Reliable email needs a sending domain you control; `velocityventuresgroup.in` could be used first, to be confirmed.
- **O6. Messaging paperwork** (entity, WhatsApp number, provider): see `messaging-paperwork-checklist.md`.
- **O7. Retention period and notice wording:** lawyer.

---

## 15. Approval record

- 2026-12-24: the owner approved this proposal as written.
- Still to answer (small): O1 budget (confirmed bands or a typed amount), O2 completed-booking counting, O3 the customer status page wording, O4 offline enquiries.
- The older enquiry parts of the blueprint were marked as replaced the same day.
- **E1 (the database pass) starts only when the owner says so.** Until then the database and the migrations are untouched.
