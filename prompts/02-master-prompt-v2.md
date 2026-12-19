# FRAMESETU — Master Build Prompt (v2)

How to use: replace every `[FILL: ...]` with your answer (delete the brackets). Anything marked "(default: ...)" is accepted as written unless you change it. Paste the finished text as the first message in Claude Code and in Codex. Save the same text as BRIEF.md in the repo and add one line to CLAUDE.md and AGENTS.md: "Read BRIEF.md before every task." Keep the logo in the repo at assets/brand/logo-original.jpg and also attach it to the first message.

---

You are a senior creative developer, art director and software architect. Design and build an extraordinary, modern, deeply interactive website for FRAMESETU, a premium dual-service brand offering all types of photoshoots and Beauty Parlour services. Do NOT write code or scaffold files yet. Read this whole brief, inspect the logo at assets/brand/logo-original.jpg, and follow "Rules of engagement" (section 10).

## 1. Brand identity and logo
- Brand: FRAMESETU. Tagline: "Every Moment Deserves Its Frame."
- Logo identity, measured from the file: warm ivory #FDFAF3, obsidian ink #0D1113, champagne-gold #D1AE7C. A thin "FRAME" with a crossbar-less A plus a bold "SETU", framed by gold viewfinder corner brackets.
- Logo decision (already made): recreate the logo as clean SVG, because the JPG sits on a cream background and cannot adapt to the dark theme. Milestone 1 delivers a light wordmark, a dark wordmark, the brackets as a separate animatable SVG, a mark-only icon for the favicon and app icon, and a transparent PNG. Keep the proportions and letterforms; do not redesign. The site header uses the wordmark and brackets without the small "PHOTOGRAPHY • FILMS • CREATIVE" line, because our two launch pillars are Photography and Beauty Parlour.
- [FILL: is "Films" also a service at launch? Default: no, revisit the lockup later if yes.] [FILL: is this logo final? Default: yes.]
- Location and service reach: [FILL: city, studio/parlour address, in-studio and on-location services, travel radius]
- Contact and socials: [FILL: WhatsApp number, Instagram handle, email, studio hours, or "use clean placeholders for now"]
- Languages and currency: [FILL: default English only; state the currency for prices]

## 2. Service pillars
Two launch pillars that feel equally premium and connected, plus optional combos.
1. Photography and photoshoots (every kind). Keep, remove or add: Wedding and Pre-Wedding · Bridal/Groom Portraits · Maternity and Newborn · Fashion and Model Portfolio · Editorial and Lifestyle · Product and Brand Shoots · Family and Events · Candid and Cinematic Reels. [FILL: final list, marking which have real images ready]
2. Beauty Parlour and styling. Keep, remove or add: Bridal and Reception Makeup (HD/Airbrush) · Party and Editorial Glam · Hair Styling and Treatments · Pre-Bridal Skincare and Facials · Nail and Grooming · Saree/Outfit Draping. [FILL: final list]
3. Signature "Frame + Glam" combos, for example a "Get Ready + Photoshoot" package for brides, creators and maternity clients. [FILL: yes or no. Default: yes.]
Per-service data the site needs: name, one-line pitch, what is included, deliverables, duration, starting price or pricing model, add-ons, studio or on-location. [FILL: provide this sheet, or say "generate clearly marked draft data".]

## 3. Audience, goal and conversion
- Audience: [FILL: default: brides-to-be, families, fashion and creator talent, and local clients wanting luxury grooming and memorable shoots]
- Primary conversion: [FILL: default: a WhatsApp enquiry or the booking drawer. Choose ONE primary and ONE secondary.]
- Pricing display: [FILL: "Starting from" plus package tiers / interactive quote estimator / "Price on consultation". Default: "starting from" plus tiers plus the estimator.]
- Media and copy: [FILL: "I have images ready: N per category, rights confirmed, client consent confirmed" or "use curated placeholders and write non-generic luxury copy". Default: placeholders, clearly flagged.]
- Team: [FILL: names, roles, short bios and photos for the photographer(s) and beauty artist(s), or omit until ready]
- Anything that must be factual (testimonials, hygiene and equipment standards, awards, statistics, prices, addresses) comes only from me. Otherwise use obvious placeholders and list them in PLACEHOLDERS.md. Never invent them.

## 4. Mobile-first and widescreen requirements
- Mobile first: design intentionally for one-handed thumb use at 375-430px: swipeable lookbook carousels, compact expandable service accordions, a sticky bottom quick-book bar (Book, WhatsApp, Call), 44px tap targets, safe-area insets, dvh/svh units instead of vh, 16px minimum form text, no hover-only interactions, a bottom-sheet booking pattern. It must not feel like a shrunk desktop page.
- Widescreen luxury: scale gracefully to 1440px and above with asymmetric editorial grids, split-screen showcases, rich negative space, hover-reveal cursor previews and multi-column magazine layouts. Re-compose at 768, 1024, 1280, 1440 and 1920px; do not stretch the mobile layout.
- Smooth scroll: desktop only (Lenis by default). Keep native touch scrolling on phones.

## 5. Visual design, typography, themes and motion
Take design inspiration only from the Awwwards and Dribbble set in section 8B. Never use a generic Bootstrap or SaaS template look.
- Brand motif, "The Frame": weave the gold viewfinder corner brackets into interactive moments (image hover frames, active cards, section transitions, focus states, a shutter-style transition, frame-counter section numbers such as "03 / 08") without overdoing it.
- Dual themes with a smooth switcher.
  1. Light Editorial (default): warm ivory surface, obsidian type, brushed champagne-gold accents.
  2. Dark Studio: deep charcoal/obsidian surface, warm ivory text, luminous gold accents for cinematic viewing.
  Contrast rule: gold on ivory is only 2.0:1, so on the light theme gold is decorative only (brackets, hairlines, fills, large icons), never small text. For gold text on ivory use a deeper gold, proposed #8A6A3B (4.8:1). Gold on obsidian is 9.1:1 and is fine for text.
- Typography: propose 2 premium pairings and recommend one. Seeds: (A) Instrument Serif + Jost, (B) Cormorant Garamond + Montserrat. Keep uppercase wide-tracked sans for nav and labels to echo the logo, and an editorial serif for emotional headlines. Self-host fonts. If Hindi or Marathi is needed, choose Devanagari-capable fonts. Use a strict spacing rhythm (8px base), a defined type scale, a 12-column grid and generous breathing room.
- Hero (the "wow" moment): it must feature both worlds, Photography and Beauty Parlour, with smooth interactive switching or split focus and a clear primary CTA. Propose two concepts and justify one. Seeds: (A) Split-focus viewfinder: two frames side by side (stacked on mobile); focus "pulls" to the one you hover, tap or swipe, the brackets snap to it, and the headline and CTA change. (B) Contact sheet: a grid of small frames from both services resolves into one hero; tapping a frame enters that world. Show the mobile treatment for each. No search-bar hero.
- Motion standards: cinematic hero entrance, scroll-triggered reveals, micro-interactions on buttons and cards, smooth page and view transitions (only if reliable on iPhone Safari), an optional first-visit viewfinder intro under 2 seconds that is skippable and never blocks content.
- 60fps rule: animate transform and opacity first. clip-path is allowed for reveals but is not as cheap on phones, so measure it on a mid-range Android. Avoid layout-thrashing scroll animation, lazy-load everything below the fold, respect prefers-reduced-motion with a calm alternative. Content is visible by default and animation enhances it.
- Priority order when things conflict: usable, then fast, then beautiful, then flashy.

## 6. Key interactive features to plan and build
1. Interactive hero showcase (section 5).
2. Dual-World Service Explorer: toggle or tabs between Photoshoots, Beauty Parlour and Combos, with expandable details, deliverables, duration and a "Book This Service" button that pre-selects the service.
3. Filterable lookbook and portfolio gallery with lightbox: filter by category (Bridal, Editorial, Maternity, Beauty Glam, and so on), smooth layout transitions, a full-screen swipeable and keyboard-navigable preview. Filters live in the URL so a filtered view can be shared.
4. Before and after slider for beauty work, with touch drag and keyboard support.
5. Package and quote estimator: the user picks shoot type, beauty service, add-ons and studio or on-location, and sees an estimated summary they can send into the booking drawer or WhatsApp with everything prefilled. It is labelled an estimate. If pricing is "on consultation", it becomes a "build my package" request summary with no totals.
6. Frictionless booking drawer (mobile sheet, desktop side panel): service prefilled, preferred date and time, studio or on-location toggle, confirmation state. The same flow exists as a full /book page for deep links.
7. Trust and local proof: testimonials carousel, studio hygiene and equipment standards, FAQ accordion, map and social links. Real content only (section 3).
8. Supporting: sticky mobile action bar, full-screen animated menu, magnetic buttons on desktop, link underline draws, form focus states, toast confirmations, a static Instagram/reels strip that links out (no heavy embeds).
Stretch, only if the performance budget allows: "saved looks" shortlist to share with the artist, WebGL hover distortion on gallery images (desktop only).

## 7. Architecture and data (learned from two reference sites, adapted)
FRAMESETU is one brand with two services, not a marketplace. Keep the architecture ideas below and leave out every marketplace feature (no vendor profiles, escrow, user-to-user chat, multi-vendor search, customer accounts).
- Rendering: server-rendered or statically generated pages so the full content is in the HTML (fast first paint, SEO-ready). Do not ship a client-only app that fills content in after load.
- Content and data layer: services, categories, packages, add-ons, portfolio items (including before/after pairs), testimonials, site settings and enquiries live behind a content layer, not hard-coded in components. Start with typed seed data and flagged placeholders. Propose a database plus object storage for images (the references use Supabase for database, storage and auth; evaluate it and alternatives and recommend one). Sketch the data model in the blueprint.
- Booking enquiry: guest flow, no customer accounts in v1. Fields: name, phone/WhatsApp, email (optional), service(s), package, add-ons, two preferred date/time options, studio or on-location (plus address if on-location), notes, consent checkbox. Store each enquiry with a status (new, contacted, confirmed, completed, cancelled) and a reference code shown on the success state. Notify me by email, and offer a WhatsApp deep link with the message prefilled. Validate on the client and again on the server with one shared schema (Zod). Add a honeypot, rate limiting and bot protection. No online payment in v1. [FILL: do you want a deposit or online payment later? Default: no.]
- Owner admin: a protected, noindex /admin where the owner can manage portfolio images, services, prices and testimonials, and view and update enquiries, so no developer is needed for routine changes. [FILL: build it? Default: yes, as optional Milestone 5 after launch; the blueprint must keep the data layer ready for it.]
- URL map (proposed): / · /photography and /photography/[category] · /beauty and /beauty/[service] · /packages · /lookbook (filters as query parameters) · /book · /about · /contact · /faq · /journal (later) · /terms · /privacy · /refund-policy · /cookie-policy · /admin. City landing pages only if I serve several cities. [FILL: one city or several? Default: one.]
- SEO plumbing: sitemap generated from the content, robots.txt that disallows /admin and /api, canonical URLs, Open Graph tags and images, JSON-LD (LocalBusiness with Service entries, BeautySalon for the parlour, WebSite), a map embed, and consistent name, address and phone.
- Images and fonts: object storage plus CDN, next/image or equivalent, AVIF/WebP, responsive sizes, blur placeholders, self-hosted fonts. A hero video must be short and muted with a poster, and falls back to an image on Save-Data or low-power devices.
- Security and privacy: secrets in environment variables only, an allowlisted admin sign-in, no personal data in URLs, a privacy notice and cookie notice that match what is collected, privacy-friendly analytics with conversion events for WhatsApp clicks, phone taps and form submissions.

## 8. References
A. Architecture-only references (how it works, never how it looks)
- https://www.lensbros.co.in/ and https://photolancer-eta.vercel.app/. They are photographer marketplaces. Their functional patterns are already summarized in section 7: server-rendered pages with JSON-LD, a database plus storage behind the content, URL-driven filtering, category pages and a generated sitemap, robots rules that hide private areas, a booking pipeline with statuses, shared Zod validation, a full set of trust and legal pages (Terms, Privacy, Refund, Cookie, FAQ, Contact, About, Guides).
- Do NOT visit them for design. Do NOT reuse their layouts, section names or order, copy, colors, fonts (avoid Bricolage Grotesque and Plus Jakarta Sans), category tile grids, city link lists or search-bar hero. In the blueprint, list which architecture patterns you adopted and confirm nothing visual or textual resembles them.
B. Design inspiration (take ideas, never layouts, code, assets or text; open each one, note what works, say what you will do differently)
- Maison MG, https://www.maisonmg.events/en/: cinematic opening, editorial motion, invitation-style enquiry. Study for the booking flow.
- Paparazza, https://cristinagottardi.com/paparazza/: film-roll opening, photo wall, exposure-effect archive. Study camera and film motifs.
- Sparrow, https://gosparrow.ca/: GSAP scroll, transitions, micro-interactions, filterable projects.
- TrueKind (Codrops write-up), https://tympanus.net/codrops/2025/06/25/designing-truekind-a-skincare-brands-journey-through-moodboards-motion-and-meaning/: SVG draw motions, hover and click micro-interactions for the Beauty side.
- Deep Beauty, https://www.deepbeautykikomilano.com/: pacing of imagery and motion.
- Browse for more: https://www.awwwards.com/websites/photography/ , https://www.awwwards.com/websites/beauty/ and Dribbble searches for "wedding photographer website" and "beauty salon website". Awards for pure salon sites are rare, so borrow for Beauty from cosmetics and skincare brand sites.
- [FILL: any site you personally like, with one line on what you like. Never one of the two marketplace sites above.]

## 9. Tech and quality bar
- Stack: [FILL: default: "recommend the cleanest stack for easy deployment and top performance". Suggested fallback: Next.js App Router + TypeScript + Tailwind CSS, GSAP with ScrollTrigger, Lenis (desktop), Motion for UI transitions, Zod, a Postgres database with object storage.]
- Deployment: [FILL: default Vercel. Do you already own a domain?]
- Performance budget: LCP 2.5s or less on a mid-range Android phone over 4G, CLS under 0.1, INP under 200ms, Lighthouse mobile 90+, 60fps scroll. Keep the initial JavaScript lean and justify every heavy library. Test with CPU throttling.
- Accessibility: WCAG 2.2 AA, semantic HTML, full keyboard and ARIA support, visible focus, lightbox and drawer focus traps, labelled fields, alt text, skip link.
- Cross-browser: latest Chrome, Safari (iOS and macOS), Firefox, Edge. Check pinned and sticky sections and viewport units on Safari.
- Engineering: clean modular components, zero console errors, responsive images, small commits, no secrets in code, every environment variable documented.
- Legal: [FILL: country or region for privacy and cookie compliance]

## 10. Rules of engagement (strict)
1. Do NOT write or scaffold code yet.
2. Step 1, clarify: ask me 5-6 sharp questions about anything ambiguous, especially the booking workflow, city and currency, photo and video assets, service details and whether to build the owner admin.
3. Step 2, blueprint: after I answer, present: the recommended stack, animation libraries and folder structure; the data model and URL map; a complete design-token system for the Light and Dark themes (palettes, type scale, spacing and grid, viewfinder motif usage); mobile and desktop wireframes or flow for every section; the motion strategy and performance budget with fallbacks; the two hero concepts with a recommendation; and the milestone plan below.
4. Milestones: M1 setup, SVG logo and design system (tokens for both themes, content layer with seed placeholders); M2 hero, navigation and Dual-World Service Explorer with service pages; M3 interactive gallery with URL filters and lightbox, before/after slider and package estimator; M4 booking flow, theme toggle, SEO, legal pages, mobile and desktop polish, build verification and deploy; optional M5 owner admin.
5. Step 3, build and verify incrementally: wait for my approval of the blueprint, then build one milestone at a time. After each, run lint, typecheck and build yourself and never claim something works without running it. Share the exact local preview and test steps, what changed, what to check on a phone and on desktop, screenshots at the main breakpoints, and known issues.
6. Do not invent facts. Use flagged placeholders and keep PLACEHOLDERS.md current.
7. Ask before adding paid services, large dependencies, changing the stack, or deleting files.
8. For subjective choices (fonts, colors, hero), show at most 2 options and recommend one.
