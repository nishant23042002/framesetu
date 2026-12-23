# Brief for the session "FRAMESETU E1: Enquiry core (database)"

(Temporary file, written 2026-12-24 so a fresh session can start E1 without this conversation. **Do not start E1 until the owner starts this session.** The owner wanted to finish redesigning the home page first. Delete this file when E1 is done.)

Build **E1: Enquiry core** for FRAMESETU exactly as approved in `docs/ARCHITECTURE-ENQUIRY-TRACKING.md` (approved by the owner on 2026-12-24), then report to the owner. This is a **database-only pass**: schema, rules, functions, views, settings, seeds, types and tests. **No screens, no app features, no changes to the home page or its styles.** Do not start E2.

## First, before changing anything
1. Run `git status` in `C:\Users\USER\FrameSetu`. The owner may have uncommitted home-page redesign work. **Do not touch, revert, stash or commit it.** `drafts/m2a-session-brief.md` is intentionally never committed.
2. **Ask the owner** to confirm that no hosted Supabase project (staging or production) holds a copy of the current migrations. If a hosted copy exists, E1 must add forward migrations instead of rewriting the enquiry ones. If none exists (expected), rewrite as described below.
3. Make sure Docker Desktop is running (it must be started from `%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe` if `docker info` fails) and the local Supabase stack is up (ports 56321 to 56329). Use the project's own commands from `web/package.json`: `pnpm db:start`, `pnpm db:status`, `pnpm db:reset`, `pnpm db:test`, `pnpm db:types`.
4. A `pnpm dev` server started by the Browser pane may hold port 3000. Before any end-to-end run, list and stop it (`preview_list`, then `preview_stop`); Playwright starts its own server and needs `pnpm build` first.

## Read first (in this order)
1. `BRIEF.md` (the owner's running record; read the business-model note at the top). Never overwrite it; add a dated entry for E1 at the end.
2. `docs/ARCHITECTURE-ENQUIRY-TRACKING.md` (**the design to build**, all of it, especially sections 3, 4, 5 and 9), then `docs/ENQUIRY-TRACKING-DECISIONS.md` (the owner's 12 decisions) and `docs/BLUEPRINT-TECHNICAL.md` sections 1 and 2 (the foundation that stays).
3. `supabase/migrations/*.sql` (8 files), `supabase/seed/`, `supabase/tests/` (three pgTAP files), `supabase/config.jsonc`. Study how the existing guard triggers, `security definer` helpers, rate limiting, audit triggers and the creator inbox view are written, and follow the same conventions (fixed `search_path`, grants closed unless opened on purpose, `is_api_caller()` pattern).
4. `web/AGENTS.md` (this Next.js is not the one you know; only matters if you touch app code, which E1 should not need, except the generated types).
5. `PLACEHOLDERS.md` and `web/src/config/placeholders.ts` (a test checks they agree).
6. `docs/MESSAGING-PAPERWORK-CHECKLIST.md` (so the message tables and templates fit the channels that will come).

## What to build (all from the architecture document)
- **Keep unchanged:** profiles, roles, settings, audit log, rate limits, jobs, taxonomy, creators, portfolio, verification, reports, consent texts, public views, the OTP code and sign-in for creators and admins.
- **Rewrite the enquiry migration** (the file with `verification_and_enquiries` and the enquiry parts of the functions, security and views migrations) so the final schema has no dead tables. Retired: old `enquiries`, `enquiry_recipients`, `quotes`, `tracking_tokens`, `notifications`, the old creator inbox view and the old guard triggers. Change `consent_records` so a customer contact can sign it (`customer_contact_id`, `user_id` optional, exactly one of them).
- **New tables (section 3):** `customer_contacts`, `enquiries` (public ID like `FS-2612-0042`, a sequential counter per IST month that widens past 9999; hashed access token; status; review state; retention fields), `enquiry_assignments` (one active per enquiry by a unique partial index), `enquiry_status_events` (append-only), `enquiry_notes` (append-only), `quotations` (versions), `bookings` (one per enquiry), `booking_revisions` (append-only), `contact_access_log` (append-only), `booking_verifications`, `disputes`, `admin_verifications`, `enquiry_customer_feedback`, `message_templates`, `message_outbox` (unique `dedupe_key`), `provider_events`, `admin_alerts`, `deletion_requests`.
- **Enums and reason codes:** the status enum with the nine statuses plus `unassigned`; reason-code lists for Lost, Cancelled and reassignment (editable by admin, seeded).
- **State machine (section 4) enforced in the database** by a trigger on `enquiries.status` plus one guarded function, with the required details (final amount and event date at Booking confirmed; a reason for Lost and Cancelled; a quotation row before Quotation sent) and admin override with a note.
- **Guarded functions (section 5.3):** `submit_enquiry` (service key only), `assign_enquiry`, `reassign_enquiry`, `change_status`, `add_note`, `save_quotation`, `report_booking`, `revise_booking`, `reveal_contact`, `log_contact_action`, `record_customer_response`, `open_dispute`, `resolve_dispute`, `record_admin_verification`, `release_held_enquiry`, `claim_alert`, `request_deletion`, `anonymise_enquiry`. Each is `security definer`, closed to public roles unless granted on purpose, writes its history rows and the audit log in the same transaction, locks the enquiry row, and is idempotent where it should be.
- **Access (section 5.3):** every table closed (RLS on, no direct writes for creators or visitors, **no delete right for any app role on any enquiry table**); a `creator_enquiries` view (security barrier) showing only the creator's active assignments, masking contact fields; contact details only through `reveal_contact` (logs every opening); creators keep their own history after a reassignment but lose contact details at once; admin reads all.
- **Verification state** as a derived value (section 3.4) from the creator's booking and the customer's separate rows; never merged.
- **Reporting views** in a separate `reporting` schema, admin and server only, IST months, definitions exactly as in section 8.2 (volume by confirmation month, conversion by enquiry month, verified value only from customer-confirmed bookings, "reported but unverified" separate, creator-wise and category-wise tables). Do not expose this schema through the public API.
- **Retention:** `anonymise_enquiry` and a function the scheduler will call later that anonymises personal data after `anonymise_after_months`, never for open or not-yet-completed bookings, keeping the business facts; the deletion-request function.
- **Settings (section 3.5):** add every new key; **set `otp_required` to `false`** (decision 2). Keep `max_recipients` only if something still uses it; otherwise remove the old recipient keys.
- **Seeds:** reason codes; message templates (email and the manual WhatsApp wording, English; WhatsApp-approved wording is drafted later); the local environment seed must still work; demo creators stay flagged. Budget bands stay flagged drafts (see open point O1: allow both a band and a typed min and max on the enquiry).
- **Generated types:** run `pnpm db:types` and fix anything in `web/src` that breaks because old enquiry tables are gone (expected: only types; the home page does not read enquiries). Keep the app building.

## Tests (the heart of this pass)
- Extend the pgTAP access matrix to every new table, view and function for: visitor, creator A, creator B, admin, and the service role. Must prove at least: a visitor cannot read or write anything; creator A cannot see creator B's enquiries; a creator cannot read contact details of an enquiry not assigned to them, and loses them on reassignment; nobody (any app role) can delete or edit history, notes, events, revisions or the access log; a creator cannot call service-only functions or change an assignment; a customer link token works only for its own enquiry and expires; `reveal_contact` always writes the log; the schema hygiene test (every table has RLS; every `security definer` function has a fixed `search_path` and is closed to public roles unless granted on purpose).
- State machine tests: every allowed move and every refused move, the required details, reason codes, admin override with note.
- Rule tests: one active assignment per enquiry, one booking per enquiry, duplicate window, public ID format and monthly counter, verification state for each case (confirmed, amount differs, denied, silence, resolved by admin), anonymisation removes exactly the personal fields and nothing else, and refuses open enquiries.
- Report definition tests with a small known data set (volume by confirmation month, conversion by enquiry month, verified value excludes amount-mismatch).
- Keep the existing 234 checks passing or update the ones for retired tables.

## Do not
- Do not build screens, routes, server actions or messaging code (those are E2 to E8). Do not touch the home page, styles, copy or tests for them.
- Do not create or pay for any account or service. Do not deploy anything.
- Do not commit, merge or push unless the owner asks. Write in `C:\Users\USER\FrameSetu` directly (not a worktree).
- Do not change `docs/ARCHITECTURE-ENQUIRY-TRACKING.md` silently. If something in it is wrong or impossible, stop and tell the owner what and why.

## Open points from the architecture file (none blocks E1; mention how you handled them)
O1 budget (band or typed range: support both columns), O2 completed counting (reports show both by confirmation month and by completion month), O3 customer status page wording (E2, not now), O4 offline enquiries (leave the `source` column ready for `admin_entry`).

## Environment (this computer)
Windows 11, PowerShell. The owner writes simple English: keep messages short and plain, give commands in their own fenced `powershell` blocks, one per command, use absolute paths. Say plainly what you verified and what you did not. Commit, merge and push only when asked.

## Done when
`pnpm db:reset` builds the whole schema from nothing without errors; `pnpm db:test` passes (all old and new checks); `pnpm db:types` is regenerated; `pnpm check` (lint, typecheck, unit tests, build) passes; the e2e tests that exist still pass (stop the dev server first); `docs/ARCHITECTURE-ENQUIRY-TRACKING.md` section 3 matches the schema (list any difference); `BRIEF.md` has a dated E1 entry; `PLACEHOLDERS.md` is still in step. Your report to the owner says: what was built, the exact commands to try it, what was verified and what was not, any decision you needed, and what E2 needs next. Then delete this brief file.
