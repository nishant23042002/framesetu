# FRAMESETU — Master Build Prompt (v3, creative discovery platform)

How to use: replace every `[FILL: ...]` with your answer (delete the brackets). Anything marked "(default: ...)" is accepted as written unless you change it. Paste the finished text as the first message in Claude Code and in Codex. Save the same text as BRIEF.md in the repo and add one line to CLAUDE.md and AGENTS.md: "Read BRIEF.md before every task." Keep the logo in the repo at assets/brand/logo-original.jpg and also attach it to the first message.

This version assumes FRAMESETU is a platform where many independent creators (photographers, videographers, makeup artists, salons) list their work and customers discover and enquire. If FRAMESETU is instead one studio selling its own services, use prompts/02-master-prompt-v2.md.

---

You are a senior product designer, creative developer and software architect. Design and build FRAMESETU, a premium, editorial-style creative discovery platform. Do NOT write code or scaffold files yet. Read this whole brief, inspect the logo at assets/brand/logo-original.jpg, and follow "Rules of engagement" (section 10).

## 1. Brand and logo
- Brand: FRAMESETU. Tagline: "Every Moment Deserves Its Frame." Descriptor: Photography • Films • Beauty • Creative.
- Logo identity, measured from the file: warm ivory #FDFAF3, obsidian ink #0D1113, champagne-gold #D1AE7C; a thin "FRAME" with a crossbar-less A plus a bold "SETU"; gold viewfinder corner brackets.
- Logo decision (already made): recreate as clean SVG (the JPG sits on cream and cannot adapt to the dark theme). Milestone 1 delivers a light wordmark, a dark wordmark, the brackets as a separate animatable SVG, a mark-only icon for the favicon and app icon, a transparent PNG, and an optional lockup with the descriptor line updated to "PHOTOGRAPHY • FILMS • BEAUTY • CREATIVE" (the current file omits Beauty). Keep the proportions and letterforms. The site header uses the wordmark and brackets only.
- [FILL: is the logo final apart from adding "Beauty" to the descriptor? Default: yes.]
- Legal entity name, domain, contact email, WhatsApp number, social handles: [FILL, or "use clean placeholders for now"]

## 2. Product vision and users
- Vision: FRAMESETU must not feel like a directory where people search for service providers. It must feel like a creative discovery platform where customers find the right professionals through their work, style, quality and services.
- Customer journey: Discover, Explore, Get Inspired, Shortlist, Compare, Enquire, Receive Quotes, Connect.
- Users and roles: customer (guest browsing and enquiries, no account needed in the MVP), creator (photographer, videographer, makeup artist, salon or parlour, studio), admin.
- Launch market: real, approved professionals from Raigad and nearby areas. The brand, data model and architecture must be ready to expand across India and internationally, with future multi-language and multi-currency support.
- [FILL: confirm FRAMESETU is the platform only, and does not also run its own studio or parlour. Default: platform only.]
- [FILL: how many approved creators do you already have for each category in Raigad and nearby? This decides which categories go live first.]
- Monetization: [FILL: default: free for creators at launch. Keep the data model ready for featured listings or subscriptions later. No payments in the MVP.]

## 3. Taxonomy (must scale without redevelopment)
All taxonomy lives in the database and is managed by admin. Adding a category, service, style, occasion or location needs no code change.
- Categories and services (client draft; propose the final structure in the blueprint):
  1. Photography: Wedding, Pre-Wedding, Candid, Traditional, Portrait and Fashion, Product, Maternity and Baby, Event.
  2. Films and Videography: Wedding Cinematic Films, Pre-Wedding Films, Event Videography, Commercial Films, Drone Videography, Reels and Social Media Videos.
  3. Beauty and Makeup: Bridal Makeup, Engagement Makeup, Party Makeup, HD Makeup, Airbrush Makeup, Professional Makeup Artists, Hairstyling, Saree Draping.
  4. Salon and Beauty Services: Beauty Parlours, Hair Styling, Skin Care, Hair Treatments, Nail Art, Spa Services, Home Beauty Services.
- Overlaps to resolve: "Hairstyling" and "Hair Styling" appear in two categories; "Professional Makeup Artists" and "Beauty Parlours" are creator types, not services; "Home Beauty Services" is a delivery mode; "HD" and "Airbrush" are both services and styles. Recommended model: services belong to one primary category; creator type (individual, studio, salon or parlour), delivery mode (studio, on-location, home visit) and style are separate dimensions.
- Styles, per category (the "Discover by Style" vocabulary, controlled and admin-managed, never free-text tags): Photography and Films: Cinematic, Traditional, Candid, Editorial, Minimal, Luxury, Creative, Natural. Beauty: Natural Makeup, Glam Makeup, HD Bridal, Airbrush, Traditional Bridal, Minimal Bridal.
- Occasions (a third filter and an enquiry field): [FILL: list the local events customers book for, for example wedding, engagement, haldi, reception, maternity, birthday. Default: the tool proposes a starter list for approval.]
- Locations: a hierarchy (country, state, district, town or area) seeded with Raigad and nearby areas. [FILL: list the towns and areas to seed.] Creators also list service areas.
- Hide any category or location that has fewer than N approved creators (default N = 3) so visitors never meet an empty page.

## 4. Features by phase
Principle: launch the discovery and enquiry experience that makes FRAMESETU different, and defer the heavy account and payment machinery.
Phase 1, MVP:
1. Home: visually powerful hero, smart search bar, category sections, large portfolio showcase, featured and verified creators, popular locations, inspiration and discovery section, a clear "Join as a Creator" option.
2. Smart search: one box that understands service, style and place together (for example "bridal makeup Alibag"), typeahead grouped by services, styles, creators and locations, typo tolerance, filters for category, service, style, occasion, location, budget and availability, and sort.
3. Discover by Style: browse every category by style, with visual examples, leading to matching creators.
4. Visual discovery: an image-led feed of approved portfolio work. Tapping an image opens it and leads directly to the creator behind it, including their other work in the same style. Filters live in the URL.
5. Creator profiles, SEO-friendly: profile photo, cover, business name, about, services, portfolio images and videos organised as albums (shoot name, place, occasion, style), packages and starting prices, location and service areas, experience, languages, availability, reviews, enquiry button, WhatsApp contact only with the creator's consent. Makeup artists get before/after pairs. Salons get a service menu with prices and appointment preferences.
6. Shortlist and compare (up to 3), no login needed: compare portfolio, services, starting price, packages, experience, location, verified reviews and availability.
7. Smart enquiry ("Get a Quote" or "Check Availability"): category-specific forms defined as data, not hard-coded. Base fields: full name, mobile number, service required, event or project type, event location, event date, approximate budget, preferred style, additional requirements. Wedding photography asks for dates and coverage needs; makeup asks for makeup type, date, location and home-service preference; salons take appointment-style enquiries. Explicit consent text names the recipients. Optional phone OTP before sending, to protect creators from fake leads. [FILL: require OTP? Default: yes if cost allows.]
8. Multi-creator enquiry: send one enquiry to up to 3 selected creators; each receives it separately. Fan-out is cheap when creators respond through a secure link (item 9).
9. Creator response without a full dashboard: creators get the enquiry by email and WhatsApp with a secure one-time link where they accept or reject, send a custom quote and update the status.
10. Customer tracking: a secure link per enquiry shows each creator's status and quote, lets the customer compare offers and connect with the preferred creator.
11. Trust: admin-approved profiles only, a "Verified" badge set by an admin after real verification (record the method and date), "Report profile" and "Report image", portfolio moderation, reviews section that shows nothing fake (see section 8).
12. Join as a Creator: an application form; an admin reviews it and creates the approved profile (assisted onboarding). [FILL: creator self-service dashboard at launch? Default: no, Phase 2.]
13. Admin panel: creator approvals, categories, services, styles, locations, profiles, portfolios and moderation, enquiries, reviews, user management, basic analytics (visits, searches, profile views, enquiries, response rate, creators per category and location).
14. Legal pages: Terms, Privacy, Cookie notice, Contact, About, FAQ, Report and takedown.
Phase 2, advanced:
- Creator dashboard: self-service profile, portfolio uploads, services, packages, availability calendar, enquiry inbox with quotes and status.
- Verified reviews: invite sent only after a creator marks an enquiry completed and the customer confirms; admin moderation.
- WhatsApp Business notifications and consent-based direct WhatsApp contact; reminders for unanswered enquiries; creator response-time stats.
- Richer analytics for admin and creators; map view of creators.
Phase 3, scale:
- Multi-language (English plus Marathi and Hindi) and multi-currency, expansion beyond Raigad with city and category landing pages at scale, featured listings or subscriptions, online deposits or payments, in-app chat, visual similarity search ("find creators with a look like this"), a PWA or app, formal verification workflows with documents.
Deliberately out of scope unless I ask: escrow and commission, a second-shooter gig board, customer accounts.

## 5. Design and experience
- Premium editorial look: minimal, elegant, modern, mobile-friendly; high-quality imagery, clean typography, smooth navigation, subtle animation. No generic templates, no unnecessary animation, no crowded layouts. The "wow" comes from the discovery experience itself, and motion only supports it.
- Brand motif, "The Frame": the gold viewfinder brackets appear in hover frames, active cards, focus states, the shortlist tray, section transitions and the image-to-creator transition, without being overdone.
- Dual themes with a smooth switcher: Light Editorial (default; ivory surface, obsidian type, champagne-gold accents) and Dark Studio (obsidian surface, ivory text, luminous gold for cinematic portfolio viewing).
  Contrast rule: gold on ivory is only 2.0:1, so on the light theme it is decorative only (brackets, hairlines, fills, large icons), never small text. For gold text on ivory use a deeper gold, proposed #8A6A3B (4.8:1). Gold on obsidian is 9.1:1 and fine for text.
- Typography: propose 2 pairings and recommend one. Seeds: (A) Instrument Serif + Jost, (B) Cormorant Garamond + Montserrat. Self-host fonts. The launch area uses Marathi and Hindi, so choose families with matching Devanagari support from the start. Strict spacing rhythm (8px base), defined type scale, 12-column grid.
- Hero: propose two concepts and justify one. Seeds: (A) Style dial: a large framed image set re-grades live as the visitor picks a style (Cinematic, Natural, Luxury...), with search directly below. (B) Frame wall: a masonry wall of real work; tapping a tile reveals style and creator, and a headline sits over it. Show the mobile treatment. A smart search bar is required, but do not copy the reference sites' hero of two text fields and a button; design a distinctive pattern.
- Mobile first: design at 375-430px for one-handed use: bottom navigation or sticky action bar, swipeable image feed, a bottom sheet for filters and for the enquiry flow, a persistent shortlist tray (up to 3), 44px tap targets, safe-area insets, dvh/svh, 16px form text, no hover-only interactions.
- Widescreen: re-compose at 768, 1024, 1280, 1440 and 1920px and above with asymmetric editorial grids, split-screen showcases, generous negative space and hover-reveal previews. Do not stretch the mobile layout.
- Motion standards: smooth scroll on desktop only (Lenis by default), native scroll on phones; animate transform and opacity first; clip-path only for reveals and measured on a mid-range Android; respect prefers-reduced-motion; content visible by default. Priority when things conflict: usable, then fast, then beautiful, then flashy.

## 6. Architecture and data (learned from two reference platforms, adapted)
- Rendering: server-rendered or statically generated pages with full content in the HTML. Profile, category, style and location pages must be indexable.
- Database: a relational database with row-level security and an object store for images. Suggested entities: users and roles; creators (type, status draft/pending/approved/suspended, verified_at, verified_method, consent flags); categories (tree); services; styles; occasions; locations (hierarchy plus service areas); creator_services; packages; albums; portfolio_items (image, video or before/after pair, service, style, occasion, location, moderation status, alt text); availability; enquiries; enquiry_recipients (status: sent, viewed, accepted, declined, quoted, booked, closed, expired); quotes; reviews; reports; consent_records; audit_log; notifications. Money is stored as integer minor units with a currency code. User-facing text is stored translatable. Category-specific enquiry forms are stored as form definitions and validated with shared schemas on client and server.
- Auth and roles: admin and creator sign-in with secure sessions; customers are guests in the MVP. Evaluate phone OTP, email link and Google sign-in. Never expose service keys to the client; least-privilege policies; audit log for admin actions.
- Enquiry privacy: a customer's contact details reach only the creators they chose, only after the consent checkbox naming them. Store the consent text version, time and recipients. Retention and deletion rules documented. Review India's Digital Personal Data Protection Act with a lawyer before launch. [FILL: who handles privacy requests, grievance contact?]
- Abuse protection: rate limits, honeypot plus bot check, optional phone OTP, duplicate-enquiry detection, a cap of 3 creators per enquiry, creators cannot see other creators' quotes.
- Search: start with the database's full-text and fuzzy matching plus structured filters; keep the search layer replaceable for a dedicated engine later.
- Images: upload, moderation queue, then optimized variants (AVIF/WebP, responsive sizes, blur placeholders) behind a CDN; every image has alt text, a creator, a style and a place. Only the creator's own work: creators warrant image rights and client consent for people shown.
- Notifications: email at launch, WhatsApp via an official business API when approved; secure one-time links for creators and customers.
- URL map (proposed): / · /c/[category] · /c/[category]/[service] · /styles/[style] · /locations/[area] · /creators/[area]/[slug] · /discover (visual feed, filters in the URL) · /compare · /enquiry/[reference] · /join · /about · /faq · /contact · /terms · /privacy · /cookies · /admin. Category-by-location landing pages once supply exists.
- SEO plumbing: sitemap generated from the database, robots hiding /admin and private links, canonical URLs, Open Graph, JSON-LD (Organization, WebSite, LocalBusiness or Service per creator, BeautySalon for salons, rating markup only when genuine reviews exist), noindex for thin or unapproved profiles.
- Internationalisation and currency: set up locale routing and translation files from day one even if only English ships first.

## 7. References
A. Architecture-only references, never for design: https://www.lensbros.co.in/ and https://photolancer-eta.vercel.app/ (two photographer marketplaces; findings checked with a real browser on public pages and with their public files). Do NOT visit them for design. Do NOT reuse their layouts, section names or order, copy, colors, fonts (avoid Bricolage Grotesque and Plus Jakarta Sans), tile grids or hero patterns. List in the blueprint which functional patterns you adopted and confirm nothing visual or textual resembles them.
Findings to build on:
- Search: PhotoLancer offers filters for genre, occasion (India-specific events such as Haldi and Mehendi), style and extras, hire type, budget bands, availability by date, verified-only and minimum rating, 5 sorts, and grid, list and map views. LensBros makes the visitor pick a city first, offers "My location" and a neighbourhood filter, and has 4 sorts. Cards show starting price, name, experience, rating, tags and a primary action.
- Profiles: PhotoLancer organises portfolios as albums (shoot name, photo count, place, occasion tag), has a "Report this image" control on every image, a video section, packages, reviews with honest empty states, years of experience, team size, languages and a sticky box with "from" price, event date and "Request a quote". LensBros profiles have about, a lightbox portfolio, services with duration, deliverables, travel fee and price, weekly availability, reviews and a booking button behind sign-in.
- Visual discovery: LensBros's inspire page links each portfolio tile to one creator and filters by hashtag in the URL, but its free-text tags are messy (typos, subjective words like "cheap"). Use a controlled, moderated style vocabulary instead. PhotoLancer's inspiration gallery was empty ("No real shoots yet") because only verified portfolios feed it: never launch a feed without enough real work.
- Trust: PhotoLancer's verified badge follows a team check of identity, portfolio and reputation, and reviews come only from completed bookings. Neither site shows a working compare view or multi-creator enquiry despite marketing claims, so both are custom work for FRAMESETU. LensBros hints at a "get bids" flow (customer posts a need, creators send offers), the closest idea to the multi-creator enquiry.
- Roles: both separate customer, creator and admin areas, and hide them from search engines. Both ship a full legal page set; LensBros's terms state it is an intermediary and that creators must hold rights to their images.
- Lessons not to repeat: loading placeholders and zero ratings ("0.0 (0)") on live pages; empty galleries; legal text left as "template pending review".
B. Design inspiration, ideas only, never layouts, code, assets or text. Open each, note what works, say what you will do differently:
- Maison MG, https://www.maisonmg.events/en/ (cinematic opening, editorial motion, invitation-style enquiry).
- Paparazza, https://cristinagottardi.com/paparazza/ (film-roll opening, photo wall, exposure-effect archive).
- Sparrow, https://gosparrow.ca/ (GSAP scroll, transitions, micro-interactions, filterable projects).
- TrueKind via Codrops, https://tympanus.net/codrops/2025/06/25/designing-truekind-a-skincare-brands-journey-through-moodboards-motion-and-meaning/ (SVG draw motions, hover and click micro-interactions).
- Deep Beauty, https://www.deepbeautykikomilano.com/ (pacing of imagery and motion).
- Browse Awwwards photography and beauty collections and Dribbble. Awards for salons are rare, so borrow for beauty from cosmetics and skincare brands.
- [FILL: any site you personally like, with one line on what you like. Never the two marketplaces in A.]

## 8. Trust, honesty and content rules
- Never display fake reviews, unverified ratings, invented creators or invented statistics. A creator with no reviews shows "New", never "0.0 (0)". Reviews appear only from customers with a completed enquiry.
- Development seed data is clearly flagged as demo, never indexed, and removed before launch. Production shows only real, approved creators.
- The "Verified" badge means an admin completed real verification. [FILL: what does verification involve for you? Default: phone and identity check, ownership check of portfolio work, and either a video call or a visit.]
- Show the verification date and method, and make the criteria public on a Trust page.
- Pricing: show "starting from" and package prices wherever creators provide them, never invented ones.
- Moderation: portfolio items enter a review queue before going public; reports go to an admin queue with a response target. [FILL: who moderates and how fast? Default: within 2 working days.]

## 9. Tech and quality bar
- Stack: [FILL: default: "recommend the cleanest stack for easy deployment and top performance". Suggested fallback: Next.js App Router, TypeScript, Tailwind CSS, a Postgres database with row-level security and object storage, Zod, an i18n library, GSAP and Lenis for motion, Vercel for hosting.]
- Deployment: [FILL: default Vercel. Do you already own the domain?]
- Performance budget: LCP 2.5s or less on a mid-range Android phone over 4G, CLS under 0.1, INP under 200ms, Lighthouse mobile 90+, 60fps scroll. Keep the initial JavaScript lean. Image-heavy pages use responsive images, lazy loading and blur placeholders.
- Accessibility: WCAG 2.2 AA, semantic HTML, full keyboard and ARIA support, focus traps in drawers and lightboxes, alt text, labelled fields, reduced-motion support.
- Security: row-level security, validated inputs, secrets only in environment variables, rate limiting, audit log, backups.
- Engineering: modular components, zero console errors, tests for enquiry, consent and permission logic, small commits, every environment variable documented.

## 10. Rules of engagement (strict)
1. Do NOT write or scaffold code yet.
2. Step 1, clarify: ask me 5-6 sharp questions, especially about creator onboarding at launch, how enquiries reach creators, which categories launch, verification, and phone OTP.
3. Step 2, blueprint: after I answer, present the recommended stack and folder structure; the data model and URL map; the design-token system for both themes; mobile and desktop wireframes or flows for every section and for the discovery feed, shortlist, compare, enquiry and creator-response flows; the motion strategy and performance budget; two hero concepts with a recommendation; a risk list; and the phased plan, challenging what I marked Phase 1 if it is too large.
4. Proposed MVP milestones: M1 foundations (SVG logo, design system and themes, taxonomy and data model with flagged demo seed data, roles, i18n and currency readiness); M2 discovery (home, smart search, category, style and location pages, visual feed, creator profile pages with SEO); M3 shortlist, compare and enquiry (category-specific forms, consent, single and multi-creator enquiry, creator response links, customer tracking, notifications); M4 admin and trust (admin panel, Join as a Creator, verification badge, reports, moderation, legal pages, analytics basics, accessibility and performance pass, deploy). Phase 2 and 3 come after the MVP is live with real creators.
5. Step 3, build and verify incrementally: wait for my approval, then build one milestone at a time. After each, run lint, typecheck, tests and build yourself and never claim something works without running it. Share the exact local preview and test steps, what changed, what to check on a phone and on desktop, screenshots at the main breakpoints, and known issues.
6. Do not invent facts, creators, reviews or numbers. Use flagged placeholders and keep PLACEHOLDERS.md current.
7. Ask before adding paid services (SMS, WhatsApp API, search, storage tiers), large dependencies, changing the stack, or deleting files.
8. For subjective choices (fonts, colors, hero), show at most 2 options and recommend one.
