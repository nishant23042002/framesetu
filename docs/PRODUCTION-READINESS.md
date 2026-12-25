# Production readiness: what is left before framesetu.in can take real creators and customers

Written 2026-12-25, after the push of commit `45da721`. Plain English, for the owner.

**Checked:** the live pages and their headers, the Vercel deployment list, the failed build log, the names (not values) of
the Vercel settings, the hosted database (read-only counts and the list of database updates), and the code and documents
in this repository.
**Not checked:** the Supabase dashboard (sign-in and email settings), Vercel dashboard settings, and anything that needed
submitting a form on the live site.

---

## 1. How framesetu.in works today

| Item | Today |
|---|---|
| What is running | The build from 24 December (`a04bca2`). The 25 December push (`45da721`) **failed to build** |
| Why it failed | The hosted database is older than the code: `column public_creators.cover_item_id does not exist` |
| Database | One Supabase project, `framesetu-staging`. It has 8 of the 14 database updates |
| What is in it | 12 demo creators, 0 real creators, 1 admin (a demo account with a test number), 0 real admins |
| Mode | Staging: hidden from Google, demo data shown, developer tools on |
| How a change goes live | Every push to `main` deploys straight to framesetu.in. No tests run first |
| Settings on Vercel | Supabase address and keys, site address, `APP_ENV`, `SMS_PROVIDER`. No payment keys, no text-message secret |

## 2. Broken or risky right now

1. **Every creator card on the live home page opens "Creator not found".** The build asks for database columns that are
   not there.
2. **Creator applications cannot work.** The applications table is not in the hosted database.
3. **Developer tools are on a public address.** Every page carries the developer helper, including a "Team admin" test
   number, and `/dev/outbox`, `/dev/styleguide` and `/dev/creator-studio` open for anyone. No way in was found today,
   because no sign-in code can be delivered there. Connecting text messages while the site is in this mode would let a
   stranger read codes and sign in as admin.
4. **Ordinary visitors most likely cannot sign in.** No text provider is connected, and Supabase's built-in email sender
   only delivers to your own project team, at a very low hourly limit
   ([email setup](https://supabase.com/docs/guides/auth/auth-smtp), [limits](https://supabase.com/docs/guides/auth/rate-limits)).
   This holds unless an email sender was added in the dashboard after 21 December.
5. **Nobody on your team has admin access on the live site.**

## 3. Which flows work end to end

| Step | In the code | On framesetu.in today | Needed |
|---|---|---|---|
| Browse creators | Yes | Home only; creator pages fail | Database updates, new build |
| Sign in | Yes | Team addresses only (see 2.4) | Email sender |
| Apply as a creator | Yes | No | Database updates, email sender |
| Team approves | Yes | No | A real admin |
| Creator builds and sends page | Yes | No | Database updates |
| Creator pays Rs 999 | Yes (hand-recorded or test) | No | Razorpay account, or record by hand |
| Page goes live | Yes | No | All of the above |
| **Customer sends an enquiry** | **No** (buttons say "Enquiries open soon") | No | Passes E1, E2 |
| Creator works the enquiry | **No** (empty screen) | No | E3 |
| Admin assigns and tracks | **No** | No | E4 |
| Booking confirmation, follow-ups, reminders | **No** | No | E5 |
| Monthly reports, export, deletion requests | **No** | No | E6 |

## 4. Everything still pending

**Accounts and services (only you can create them)**
- Email sender and its DNS records. framesetu.in currently rejects all mail by design, so the records must change.
- Vercel Pro (the free plan is for non-commercial use) and a Supabase Pro project for production (free projects pause
  when idle).
- Razorpay (payments), Cloudflare Turnstile (spam check, free tier).
- Later: Meta WhatsApp Business and SMS registration (DLT). Start the paperwork now because it is slow.

**Enquiry system (the core of the business, none of it built)**
- E1 database, E2 customer form and status page, E3 creator inbox, E4 admin operations, E5 messages and booking
  confirmation, E6 reports and retention. Design: `ARCHITECTURE-ENQUIRY-TRACKING.md`.
- That design assumed the first database files had never been deployed. **They have.** E1 must add new database files,
  not rewrite old ones.
- No scheduled job exists yet (reminders and follow-ups need one). No spam check or hidden trap field on public forms.

**Creator and team side**
- No email to the team or creator when an application arrives, is decided, or a page is approved.
- Payments: Razorpay never run against a real account; no webhook (a payment can be missed if the browser closes); no
  renewal reminders, refunds or GST invoices.
- Availability and albums editors. A second sign-in step for the team.

**Public pages**
- Style pages, service pages and the compare page from the page map.
- Marathi (the site is English only). Profile view counts. Reviews (planned for later).

**Content and legal**
- Terms, Privacy and Cookies are drafts. Need a lawyer, a grievance officer, the legal business name, and how long
  data is kept.
- `web/src/config/site.ts` still has a made-up domain, WhatsApp number, business name and social handle.
- Confirm the list of services and towns, and real price ranges.
- Real creators. A town or category stays hidden until it has 3 approved creators.
- Founder photos for Our Story.

**Operations and safety**
- No error page for a crash, no error reporting, no uptime watch.
- No backup plan or restore test.
- No automatic tests before a deploy, and no preview step before going live.
- Full security policy (CSP), security review, load check, speed and accessibility pass, real-phone testing.
- The build picks Node 26 because `package.json` says `>=24`. Pin it to 24.

## 5. How to fix it, in order

### Phase 0: make the live site safe and current
1. Developer tools only on a developer's computer, never on a public address. **Done in the code, not yet deployed.**
2. Apply the 6 missing database updates (`20261224100000` to `20261228100000`) to the hosted project, then redeploy.
   **Tried on a local copy of the hosted database: all 6 applied, no rows lost. Not yet applied to the real one.**
3. Pin Node 24. **Done in the code, not yet deployed.**

**Done when:** the build passes, creator cards open a page, `/dev/outbox` is "not found", and no test number is in the
page source.

### Phase 1: creator applications work for real
0. Turn on the sign-in code limits for every public address first. Staging has them off, which would let anyone
   flood an inbox with codes once email works.
1. You create an email sender; add it in Supabase with our two code-email templates and the DNS records.
2. Two real admins sign in once by email; then grant them the admin role and remove the demo admin.
3. Build the notification emails (new application, decision, page approved).
4. Confirm the service and town lists.

Text messages are **not** required to start: applicants sign in by email and the team confirms their phone number with a
call, which the code already supports.

**Done when:** a stranger applies, you approve, they add 8 photos, you approve the page, you record the payment, and the
page is live.

### Phase 2: enquiries
E1, E2, E3, E4, then the email part of E5, with the scheduled job and the spam check. Each pass is built and checked
before the next.

**Done when:** a visitor enquires, the creator updates it, the admin sees and can reassign it, and the customer confirms
the booking.

### Phase 3: the real launch
1. A new, clean production Supabase project with no demo data. Set `APP_ENV=production`. Keep the current project for
   testing, on a separate address.
2. E6, then E7: backups and a restore test, error pages and reporting, security review, speed and accessibility.
3. Legal pages signed off, real business details in place, Razorpay live keys and webhook.
4. Let Google in (sitemap, Search Console).

### Phase 4: after launch
WhatsApp and SMS, Marathi, style and service pages, compare, availability, reviews.

## 6. Decisions needed from you

1. Should framesetu.in stay the client demo until Phase 3, or become the real site sooner?
2. Open creator sign-up as soon as Phase 1 works, and open to customers only after Phase 2? (Recommended.)
3. Start E1? The database is not touched for enquiries until you say so.
4. Who are the two admins?
5. Small enquiry points: budget as fixed ranges or typed by the customer; plain three-step status page for customers;
   should the team be able to enter phone-call enquiries by hand?
