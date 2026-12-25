# Who can go where: roles, doors and protections

See also `FLOW-REVIEW-2026-12-24.md` (what each part of the site shows to each kind of person, before and after).

Written 2026-12-24, revised the same day (one sign-in for everyone but the team; development now behaves like production). This is how sign-in and access work, in plain English. **Checked** means it was run on this computer; **not checked** means it was not.

---

## 1. The idea

Everyone has one identity: a mobile number, proved with a 6-digit code. What a person may do depends on their **role**, kept in the database and never set from the browser.

**Nobody chooses a role when signing in.** A person is a customer first. They become a creator only by **applying** and being **approved by the team**. After that the same account simply has a Creator Studio. There is no "creator sign-in".

| Who | Role | How they get it | Their door | Their area |
|---|---|---|---|---|
| A customer (or visitor) | `customer`, everyone has it | Automatically | The website's sign-in window, or none: a customer does not need an account to send an enquiry | The public website |
| An applicant | still `customer` | Sent an application at `/join` | The same sign-in window | The website, plus a status page at `/join` |
| A creator | `creator` | The team approved the application | **The same sign-in window** | `/creator` (their working area, no public website around it) |
| The team | `admin`, `moderator`, `verifier` | Given by an admin, never by the person | `/admin/login`, **not linked anywhere on the website** | `/admin` (the console) |

So there are **two doors only**: the team's own page, and the website's one sign-in for everybody else. The rules for where someone lands are in one small tested file, `web/src/lib/auth/role-home.ts`.

### Why creators still sign in (and why not through a separate door)

A creator has to prove who they are to change a page, upload photos or read enquiries, otherwise anyone could edit anyone's page. So **signing in cannot be removed**. What *can* be removed is a separate creator door. Having one meant a person could present themselves as a creator before the team had agreed. Now: apply (needs a verified number) → the team reads it → approved → that same account gets a Creator Studio. This is how marketplaces such as Airbnb, Etsy and Urban Company work.

## 2. The journey, step by step

1. **Visitor** browses and sends enquiries. No account needed.
2. **Signs in (optional)** to keep a shortlist and have details pre-filled for enquiries. Stays on the page they were reading.
3. **Becomes an applicant:** "Join as a Creator" (header and home page). Signed out, it asks them to sign in with a code first (so the team knows the number is real). They fill the application and send it.
4. **Waits.** The header's button now says **Your application** and the account menu shows its state (*With the team*, *Changes asked*, *Not approved*). `/join` shows the same, with the team's note.
5. **The team decides** (admin console). *Changes asked* reopens the form with their answers filled in. *Not approved* shows the note and offers **Send a new application** (earlier answers filled in). *Approved* gives the account the creator role and a draft profile.
6. **Becomes a creator.** The header's button becomes **Creator Studio**. They fill the profile, add photos, confirm they may show them, and send the page for approval. The team approves it and the page goes live.

A team member cannot apply (team accounts and the creator role are kept apart); `/join` tells them so. A creator who opens `/join` is sent to their area instead of seeing an application.

## 3. The doors admit only their own people

- **Team page** (`/admin/login`): anyone who is not on the team is refused after the code ("This number is not on the FRAMESETU team") and **no session is created**.
- **Website window**: a team member who signs in here is refused and pointed to the team page. Staff accounts have one door.
- These checks happen on the server **before** any session cookie is written. The refusal appears only after a correct code, so the doors cannot be used to find out who is on the team.
- After a correct code on the website's window: the team goes to the console; everyone else **goes back to the page they were on**. A creator who asked for `/creator` while signed out comes back to it; a customer who asked for it is sent to the application, the only way in.

## 4. The areas are closed

| Visitor | `/admin/...` | `/creator/...` |
|---|---|---|
| Not signed in | Turned away to `/admin/login`, with the page they wanted remembered. Done before the page is even built | Turned away to the website's sign-in, which brings them back |
| Signed in, a customer or applicant | A plain **404**, as if the console did not exist | Sent to `/join` (the application) |
| Signed in, a creator | A plain 404 | Their area |
| Signed in, team | The console. A **moderator** sees only the photo queue; the other screens are 404 for them | Sent to `/join`, where they are told team accounts cannot apply |

Every page and every action checks the role again, not just the frame around them: hiding a link is not protection. The database has its own rules too (row-level security), so even a mistake in the web code cannot let a customer read a creator's private details.

## 5. Sessions

- Customers and creators stay signed in for **30 days**; the team for **12 hours**.
- Decisions that change what customers see (approve an application, approve a page) need a **fresh code** (entered in the last 5 minutes); the person is sent to the team page to enter one.
- **Sign out** is in the console and Creator Studio header and in the website's account menu. It clears the cookies and ends the session on the server. The Creator Studio also has a **Website** link back to the public site.
- The session cookies are HTTP-only (scripts cannot read them). The sign-in code can be tried only 5 times; codes are limited per number and per address.

## 6. Protections added to every response

Set in `web/src/proxy.ts` from `web/src/lib/security/headers.ts` (tested):

- Everywhere: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and the safe parts of a Content-Security-Policy (`base-uri`, `form-action`, `object-src`).
- In production also: `X-Frame-Options: DENY` and `frame-ancestors 'none'` (nobody can put the site in a frame), and `Strict-Transport-Security` (always https).
- `/admin` and `/creator`: `Cache-Control: private, no-store` and `X-Robots-Tag: noindex` (never kept in a cache, never listed by a search engine). They are also in `robots.txt`.
- **A full Content-Security-Policy is not set yet**: the pages use small inline scripts (theme, structured data). Doing it properly means adding a per-request token; it is on the list below.

## 7. Everything the team does is recorded

- Every team sign-in is written to the audit log (who and when, never the code or number).
- Approvals, photo decisions and role changes are written by database triggers with **the admin's own session**, so the log names the person. The log cannot be edited or deleted by anyone.

## 8. Development behaves like production

The aim: what you click in development is exactly what customers will click. **The forms carry nothing extra.** Only two things differ, and both are switched by one setting (`APP_ENV`):

| | Development / staging | Production |
|---|---|---|
| **The code** | Nothing is texted. A small **Dev** button (bottom-left on a computer, under the header on a phone) plays the part of your phone: the "text message" arrives in it, and **Enter code** types it into the real form. It also has one-tap **test accounts** and, on the application, **sample answers**. It is a separate piece that is not part of any form and its code is never loaded in production | A real text message through the chosen provider (placeholder until the owner picks one; see `PLACEHOLDERS.md`). Until then production offers email codes only |
| **Security switches** | Code limits (per number, per address, per hour) and the strict headers (`X-Frame-Options`, HSTS, `frame-ancestors`) are off, so testing is not blocked | All on |
| Test numbers (`+91 00000 000xx`) | Accepted | Refused |
| `/dev/*` pages | Available | 404 |

**Developer tools are for a developer's computer only** (`APP_ENV=local`). The **Dev** button, its test accounts and sample answers, and the `/dev/*` pages are off on staging too (changed 2026-12-25), because staging is a public address. The other rows above apply to staging as written.

Everything else (the doors, the roles, who lands where, sessions, the application, approvals, photos, the audit log) is identical in both.

## 9. What is still open

| Item | Why it matters |
|---|---|
| **Two-step check for the team** (a second factor beyond the mobile code, such as an authenticator app) | A phone number can be taken over (SIM swap). Strongly recommended before launch for admins. Needs a decision |
| **Messages when something is decided** ("your application was approved", "changes asked") | Today the applicant sees it next time they open the site (header button and `/join`). A text or email needs the SMS provider's approved message templates (India requires them) or the email sender. Both are the owner's to arrange |
| **Allow-list of team numbers or emails**, and a screen to give and remove roles | Today roles are given in the database. A team-management screen is part of M5a |
| **Full Content-Security-Policy** | Described in section 6 |
| **Alerts to the team** on a new team sign-in from a new device, and on repeated failed attempts | Needs the email sender |
| **Idle time-out** (sign out after a quiet hour) on top of the 12-hour limit | Small to add; a product choice |
| **Production SMS provider** | Without one, production only offers email codes. Creators who sign in by email have no verified number (the Creator Studio says so) |
| **A "my account" page for customers** (change number or email, delete account) | Customers have no account by design for enquiries (decision 2, enquiry architecture); a page for those who do sign in comes with "my enquiries" (E-passes) |
| **Account recovery** if a number is lost | Today: the team changes the number by hand |
| **Withdrawing an application** | The database allows it; there is no button yet |

## 10. Where it is in the code

- Doors and landing: `web/src/lib/auth/role-home.ts`, `web/src/app/[lang]/(site)/sign-in/actions.ts`, `web/src/components/auth/SignInModal.tsx`
- Team page and frames: `web/src/app/[lang]/(portal)/admin/`, `web/src/app/[lang]/(portal)/creator/`, `web/src/components/portal/`
- The header's account menu and call to action: `web/src/components/layout/AccountMenu.tsx`
- The application and its states: `web/src/app/[lang]/(site)/join/`
- The public website's own frame: `web/src/app/[lang]/(site)/layout.tsx`
- Guards: `web/src/lib/auth/guards.ts`; early gate and headers: `web/src/proxy.ts`
- The development helper: `web/src/components/dev/`
- Tests: `tests/unit/role-home.test.ts`, `guards.test.ts`, `security-headers.test.ts`, `tests/e2e/access.spec.ts`, `tests/e2e/join.spec.ts`
