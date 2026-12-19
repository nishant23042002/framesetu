# FRAMESETU — Master Build Prompt (v1)

How to use: replace every `[FILL: ...]` with your answer (delete the brackets). Anything marked "(default: ...)" is accepted as written unless you change it. Paste the finished text as the first message in Claude Code and in Codex. Save the same text as BRIEF.md in the repo and add one line to CLAUDE.md and AGENTS.md: "Read BRIEF.md before every task."

---

You are a senior creative developer and art director. Build the website for FRAMESETU in this repo. Do NOT write code or scaffold files yet. Lock the plan first, following "Rules of engagement" at the bottom.

## 1. Project overview
- Brand: FRAMESETU. Tagline: "Every moment deserves its frame." The logo also carries the descriptor "Photography • Films • Creative".
- Logo file: assets/brand/logo-original.jpg (a JPG on an ivory background; see section 8 for the SVG work).
- Business type: local service business with two launch services: (1) Photography, covering every kind of photoshoot, and (2) Beauty Parlour. [FILL: is "Films" also a service at launch? The logo lists it, but you named only two services.] [FILL: is the Beauty Parlour the same brand, same location and same team as the photography studio?]
- Location and service area: [FILL: city, studio/parlour address, do you shoot on location, travel radius]
- Languages: [FILL: English only / English + Hindi / other]. Currency for prices: [FILL]
- Main goal: a mobile-first, fully responsive, premium website that gives a "wow" first impression, presents both services professionally, and turns visitors into booking enquiries.
- Audience: [FILL: who books you, e.g. brides and families, couples, women 18-40, expecting parents, models, small businesses]
- Primary CTA: [FILL: choose ONE: Book a session (form) / WhatsApp us / Call us]. Secondary CTA: [FILL]
- Success looks like: more enquiries and WhatsApp clicks, Lighthouse mobile performance 90+, and a site the owner can keep updating.

## 2. Services (launch scope)
- Photography categories. Keep, remove or add: Wedding · Pre-wedding · Engagement · Maternity · Newborn and baby · Family · Portrait · Fashion and model portfolio · Corporate and headshots · Product · Event · Birthday. [FILL: final list, marking which have real images ready]
- Beauty Parlour services. Keep, remove or add: Bridal makeup · Party and occasion makeup · Hair styling · Hair spa and treatments · Facial and skin care · Threading and waxing · Manicure and pedicure · Nail art. [FILL: final list]
- Combined offer idea (default: include): "Glam + Frame" packages that pair a makeup session with a photoshoot. [FILL: keep or drop]
- Pricing display: [FILL: exact prices / "starting from" / named packages / on request]
- Team: [FILL: names, roles, short bios, photos for the photographer(s) and beauty artist(s)]

## 3. Pages, sections and interactivity
Proposed sitemap (adjust if needed):
- Home: a long-scroll story (intro, hero, two-service entry, featured work, how it works, packages teaser, testimonials, social strip, FAQ, final CTA, footer)
- Photography: category overview, plus a gallery page per category
- Beauty: service menu, lookbook, before/after
- Packages and pricing
- Book: multi-step enquiry
- About, team and studio
- Contact: map, hours, WhatsApp, call
- Legal: privacy, terms, cancellation policy
- Later: a journal/blog for SEO

Interactions, in priority order (must-have first):
1. Intro (first visit only, under 2 seconds, skippable): the logo's corner brackets draw in like a viewfinder, then the hero "exposes". Never block content behind it.
2. Hero: full-bleed image or short video inside animated frame brackets; the frame zooms to fill the screen on scroll. Desktop cursor becomes a viewfinder with a small label.
3. Two-service entry: two large "frames", Photography and Beauty. Stacked on mobile; side by side on desktop with hover expansion.
4. Portfolio: filter by category, contact-sheet or masonry grid, "focus pull" effect (blur to sharp) on hover or when scrolled into view, a full-screen lightbox with swipe, keyboard and pinch-zoom, and deep-linkable images. One horizontal "film strip" section.
5. Beauty: expandable service menu with prices, a drag before/after slider, a lookbook.
6. Scroll storytelling: pinned sections, split-text reveals, image mask reveals, subtle parallax, frame counters like "03 / 08" as section markers.
7. Sticky mobile action bar: Book · WhatsApp · Call.
8. Booking: multi-step form (service, category or package, preferred date and time, details, confirm) with validation, a success state and a WhatsApp prefilled-message fallback. Spam protection included.
9. Full-screen animated menu, plus page transitions (a "shutter" wipe) only if they run reliably on iPhone Safari.
10. Light and dark theme toggle. [FILL: do you mean only a light/dark toggle, or a different look per service, for example cinematic dark for Photography and soft ivory for Beauty? Default: toggle only.]
11. Testimonials carousel, Google reviews link, and a static Instagram/reels strip that links out (no heavy embeds).
12. Micro-interactions: magnetic buttons (desktop), button hover fills, link underline draw, form focus states, toast confirmations.
Stretch, only if the performance budget allows: a quote estimator or "Glam + Frame" configurator, desktop-only WebGL hover distortion on gallery images, a virtual studio tour.

## 4. Visual and UX direction
- Brand colors, measured from the logo: ivory #FDFAF3, ink #0D1113, sand-gold #D1AE7C.
- Contrast rule: ink on ivory is 18.2:1 (great). Gold on ivory is only 2.0:1, so use sand-gold for decoration only (brackets, hairlines, fills, large icons), never for small text. For gold text on ivory use a deeper gold, proposed #8A6A3B (4.8:1). Gold on ink is 9.1:1, fine for text in dark mode.
- Core concept, "The Frame": the logo's corner brackets are the brand's viewfinder. Make it the visual language: frames around images, bracket corners on cards and buttons, aspect-ratio frames (3:2, 4:5, 16:9) as the grid, frame-counter section numbers, a shutter-style transition.
- Hero concepts to propose in the blueprint (pick one and justify, or beat them): (A) Viewfinder: the hero image sits inside live brackets and zooms to full screen on scroll. (B) Contact sheet: a grid of small frames resolves into one hero image and headline. Show the mobile treatment for each.
- Typography: the logo is a wide-tracked geometric sans, "FRAME" in a light weight and "SETU" in bold, with an A that has no crossbar. Keep uppercase, wide-tracked sans for nav and labels, and add an editorial serif (italic for emphasis) for emotional headlines. Propose 2 pairings and recommend one. Seeds: (A) Instrument Serif + Jost, (B) Cormorant Garamond + Montserrat. Verify the closest free match to the logo by overlaying it. If Hindi or Marathi is needed, choose fonts with Devanagari support.
- Spacing and rhythm: an 8px base scale, a defined type scale, consistent section padding, large breathing room, and a strict grid. Premium comes from restraint. Do not let it look like a template.
- Avoid: a centered generic hero over a gradient, three-card feature rows, stock icon sets, and motion for its own sake.
- Motion principles: fast (150-400ms for UI, longer only for storytelling), eased, purposeful. Animate transform and opacity only. Content is visible by default, and animation enhances it. Respect prefers-reduced-motion with a calm alternative.

## 5. Reference sites (inspect first, then summarize patterns)
Open each one, note what makes it work, and state what you will do differently. Take ideas, never layouts, code, assets or text.
- Maison MG (luxury wedding planner): https://www.maisonmg.events/en/. Cinematic opening film, editorial motion, chapter-style sections, an enquiry designed like an invitation. Study this for the Book flow and the wedding audience.
- Paparazza (photography-themed): https://cristinagottardi.com/paparazza/. Film-roll opening, logo intro leading to a photo wall, an archive index with an exposure effect. Study how it uses camera and film motifs.
- Sparrow (photobooth studio): https://gosparrow.ca/. GSAP scroll and transitions, micro-interactions, filterable projects. Study the filter and transitions.
- TrueKind (skincare brand, Site of the Day), documented in a Codrops write-up: https://tympanus.net/codrops/2025/06/25/designing-truekind-a-skincare-brands-journey-through-moodboards-motion-and-meaning/. SVG draw motions, button hovers, click animations. Study the micro-interaction layer for the Beauty side.
- Deep Beauty (Kiko Milano, Site of the Day and Developer Award): https://www.deepbeautykikomilano.com/. Study how it paces imagery and motion for beauty.
- Browse for more: https://www.awwwards.com/websites/photography/ and https://www.awwwards.com/websites/beauty/ . Awards for pure salon sites are rare, so for the Beauty side borrow from cosmetics and skincare brand sites rather than salon templates. Also browse Dribbble searches for "wedding photographer website" and "beauty salon website".
- [FILL: any site you personally like, with one line on what you like about it]

## 6. Mobile-first, and equally premium on large screens
- Design at 360-430px first. Then scale up and re-compose at 768, 1024, 1280, 1440 and 1920px and above. Large screens get their own layout: a 12-column grid, a max content width with generous gutters, larger imagery, and desktop-only enhancements (custom cursor, horizontal scroll sections, hover reveals, depth parallax). Do not just stretch the mobile layout.
- Mobile specifics: reachable thumb-zone navigation, 44px minimum tap targets, safe-area insets, dvh/svh units instead of vh, no hover-only interactions, swipe galleries, 16px minimum form text (prevents iOS zoom), no horizontal overflow, a bottom-sheet pattern for quick booking.
- Smooth scroll: use it on desktop only (Lenis, default). Keep native touch scrolling on phones.

## 7. Tech, performance and quality
- Stack: recommend the best fit and justify it. (default suggestion: Next.js App Router + TypeScript + Tailwind CSS; GSAP with ScrollTrigger for scroll storytelling; Lenis for desktop smooth scroll; Motion for UI and state transitions; no WebGL in v1 unless it passes the budget.)
- Content updates: the owner must be able to add photos and edit prices without code. [FILL: who updates the site after launch, you or a developer?] (default: simple typed content files in v1, a headless CMS in the last milestone.)
- Images and video: next/image or equivalent, AVIF/WebP, responsive sizes, blur placeholders. Hero video must be short, muted, with a poster, and replaced by an image on Save-Data or low-power devices.
- Backend: v1 is an enquiry form that sends an email and offers WhatsApp. No online payments in v1. [FILL: do you need a live availability calendar or online advance payment later?]
- Hosting: Vercel preview first. [FILL: do you already own a domain?]
- Priority order when things conflict: usable, then fast, then beautiful, then flashy.
- Budget: LCP 2.5s or less on a mid-range Android phone over 4G, CLS under 0.1, INP under 200ms, Lighthouse mobile 90+, 60fps scroll. Keep the initial JS lean and justify every heavy library. Test with CPU throttling.
- Accessibility: WCAG 2.2 AA, semantic HTML, full keyboard use, visible focus, lightbox focus trap, labelled form fields, alt text, skip link, reduced-motion support.
- Cross-browser: latest Chrome, Safari (iOS and macOS), Firefox, Edge. Check Safari behavior for sticky/pinned sections and viewport units.

## 8. Content, brand assets and legal
- Real photos and video decide whether this site feels premium. [FILL: how many portfolio images per category exist, do you own the rights, and do clients consent to being shown?] If real images are missing, use clearly marked placeholders and list them in PLACEHOLDERS.md. Never invent testimonials, prices, awards or statistics.
- Logo work (milestone 0): recreate the logo as clean SVG without changing the design (keep the proportions, the light "FRAME" and bold "SETU", the crossbar-less A, and the gold corner brackets). Deliver: a light-theme wordmark, a dark-theme wordmark, a transparent PNG, and a mark-only icon for the favicon and app icon. [FILL: is this logo final?]
- Copy tone: [FILL: 3 words, default: warm, confident, minimal]. Write short sentences. Mark all generated copy as draft.
- Social and contact: [FILL: Instagram, YouTube, Facebook, phone, WhatsApp number, email, opening hours]
- Legal pages: privacy policy, terms, cancellation and refund policy, cookie notice if your region requires it. [FILL: country/region for compliance]

## 9. SEO and local discovery
- Metadata and Open Graph image per page, sitemap, robots, clean URLs, one H1 per page, descriptive alt text and file names.
- Structured data: LocalBusiness with Service entries, using the BeautySalon type for the parlour side.
- Keep name, address and phone identical everywhere, add a map embed, and link a Google Business Profile.
- Privacy-friendly analytics. Track WhatsApp clicks, phone taps and form submissions as conversions.

## Rules of engagement
1. First reply: no code. Ask at most 5 focused questions. After I answer, present a blueprint: stack and folder structure, design system (tokens, type pairing, spacing and grid), motion strategy, performance budget with fallbacks, two hero concepts, and a 4-milestone plan.
2. Proposed milestones: M0 foundations (tokens, fonts, logo SVGs, layout shell, motion setup); M1 the Home "wow" experience; M2 services, galleries and packages; M3 booking, contact, legal, SEO, accessibility and performance pass, deploy.
3. Inspect the reference sites before designing, and summarize the patterns you will use.
4. Build one milestone at a time and wait for my approval. After each: what changed, how to run and preview it, and what to check on a phone and on desktop. Include screenshots at the main breakpoints.
5. Run lint, typecheck and build yourself before saying anything is done. Never claim it works without running it.
6. Small commits, no secrets in code, document every environment variable.
7. Ask before adding paid services, large dependencies, changing the stack, or deleting files.
8. For subjective choices (fonts, colors, hero), show at most 2 options and recommend one.
