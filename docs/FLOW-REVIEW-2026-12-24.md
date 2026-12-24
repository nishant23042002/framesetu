# Flow review: what was wrong, what changed, and why

Written 2026-12-24 after a review of the whole website as one flow (visitor, customer, applicant, creator, team). Each row says what it was **before**, what it is **now**, and **why**. Detail of who may go where is in `ACCESS-AND-ROLES.md`.

## 1. The rule behind every change

> **Every destination is reachable from exactly one obvious place for a given person, and nothing is offered to someone it is not for.**

A person is one of five kinds, and the website is drawn for that kind:

| Kind | How they get there | The website shows them |
|---|---|---|
| Visitor | Not signed in | Sign in, Join as a Creator |
| Customer | Signed in, no application | Account menu (name, Sign out), **Become a creator** |
| Applicant | Applied, not yet creator | Account menu, **Your application** |
| Creator | Application approved | One button: **Creator Studio**. No account menu, no sign-out, no invitation to join |
| Team | Role given by an admin | One button: **Team console** (same) |

Working areas (Creator Studio, Team console) own their own **Sign out**, name and session time. The public website is for browsing and enquiring.

## 2. Before and after

### Flow and architecture

| Area | Before | After | Why |
|---|---|---|---|
| Who is signed in | Each part of a page (header button, phone tab, modal) asked the server separately | One shared store (`lib/auth/use-session.ts`): asked once per page, shared, refreshed on sign-in/out | One truth, fewer requests, no part disagreeing with another |
| "Join as a Creator" | Hard-coded in four places that cannot know who is signed in: header, phone menu, footer, home band (and a fifth: a "town not listed" link on the home page) | Header, phone menu, footer and home band all follow the person through one component (`JoinGate`). A creator or team member never sees an invitation to apply | A creator being asked to "join" is a bug in trust |
| "Town not listed?" link | Sent customers to the **creator application** | Removed | It sent the wrong audience to the wrong place. A real "request a town" form is on the open list |
| Footer | The Join link appeared twice (big button and a column link) | Once | Duplicate with the same result |
| Header for a creator | A "Creator area" button **and** a menu with "Creator area" and "Sign out" (same destination twice) | One "Creator Studio" button | One destination, one place |
| Header for a customer | Button "Become a creator" **and** the same item inside the menu | Button for the next step; menu holds the person and Sign out only | No repeats |
| Sign out | Inside the public site for creators and team as well as in their areas | Creators and team sign out **inside** their own area. Customers sign out from the website menu | A sign-out belongs where the session's work happens |
| Phone tab (4th) | "Sign in" for everyone, even after signing in | Sign in for visitors; Account for customers; **Studio** / **Console** for creators and team, going straight to their area | The tab should do what the person needs |
| Phone menu | Sign in link always shown | Shown only to visitors; Join becomes Creator Studio for creators | Same rule |
| Sign-in window after sign-in | Always offered Sign out | Not for creators and team (their area has it) | One place |
| Naming | "Creator area" in some places, "Creator" in others | **Creator Studio** everywhere (header, phone tab, window, page titles, status page) | One name for one thing |
| Dead code | `AdminNav` and `CreatorNav` (old, unused, duplicating the portal navigation) | Deleted | Two navigations for one area invite drift |

### UI and UX of the Creator Studio

| Area | Before | After | Why |
|---|---|---|---|
| Form fields | **No borders at all**: the field styles were tied to a wrapper that only the design-preview page used, so inputs looked like plain text | Field styles apply everywhere in the studio and the application | Fields must look like fields |
| Overview of a live page | Said "Your page is live" and, below it, "Before you send your page" with unmet steps (contradiction) | The send-your-page steps appear only while the page is a draft or came back. A live or waiting page shows "Your page at a glance" (photos, profile, email) | The screen must match the state |
| Overview duplicate | A "View my page" button and a menu entry | The menu entry only | No repeats |
| Email check on a live page | Mixed into the send checklist | Its own block with a reason ("the team uses it to reach you") | Say why a step exists |

### Functionality

| Area | Before | After |
|---|---|---|
| Creator sign-in | A page of its own | None. Same sign-in as everyone; creator is the result of an approved application (done earlier today) |
| Console errors | Five repeated "same key" errors (place names shared by a district and a town) | Fixed, and a test now fails on any console error across the main pages for each kind of person |

## 3. Still open (not changed, and why)

| Gap | Why it is open |
|---|---|
| Messages when a decision is made (approved, changes asked) | Needs the SMS provider's approved templates or an email sender, both yours to arrange |
| "Request a town" for customers | Needs a small form and somewhere to send it; it belongs with the enquiry work (E passes) |
| Withdraw an application | The database allows it; no button yet |
| A customer's own account page (change number or email, delete account) | Comes with "my enquiries" |
| Studio screens not built yet: packages and prices, availability, enquiries inbox, reviews | Planned passes; the Studio shows only what works today |
| Second check for the team's sign-in | Needs a decision (authenticator app) |
| Idle time-out, full content-security policy, team-management screen | Listed in `ACCESS-AND-ROLES.md` |
| Dark mode and the phone layout of the studio pages | Not checked visually in this pass |
