# FRAMESETU — Master Build Prompt (v7, platform, Maison logo kit in Midnight Platinum, homepage preview and About page included)

How to use (this file is prompts/07-master-prompt-v7-platform.md; v7 is v6 plus the About page and founders, section 6A and Appendix A): paste the text below as the first message in Claude Code and in Codex. Save it as BRIEF.md in the repo and add one line to CLAUDE.md and AGENTS.md: "Read BRIEF.md before every task." The repo must contain assets/brand/logo/ (the finished logo kit), assets/brand/logo-original.jpg, design/homepage-preview/ (screenshots and source of the approved homepage direction, plus the About page design, Layout A chosen by the owner) and inputs/item-07-about-and-founders.md (the client's About-page and founder copy, verbatim). Attach the three screenshots to the first message too. Items the client will supply later (domain, contact details, legal entity) are deliberate placeholders; so are the founders' photographs, which are not supplied yet (6A.6).

---

You are a senior product designer, creative developer and software architect. Design and build FRAMESETU, a premium, editorial-style creative discovery platform. Do NOT write code or scaffold files yet. Read this whole brief, inspect the logo at assets/brand/logo-original.jpg, and follow "Rules of engagement" (section 11).

## 1. Brand and logo
- Brand: FRAMESETU. Tagline: "Every Moment Deserves Its Frame." Descriptor: Photography • Films • Beauty • Creative.
- Logo identity (decided by the owner: Maison style, Midnight Platinum palette): wide-tracked Cormorant Garamond capitals, a lighter "FRAME" beside a heavier "SETU", over a hairline with a small diamond and the tagline, inside the original viewfinder corner brackets (top-left and bottom-right, square-cut), now platinum. Palette: ink #0A1224, cloud #F5F6F8, midnight #0A1226, platinum #9FABC2 (brackets on dark), steel #7C89A6 (brackets on light), slate #46557A (accent text on light), mist #B9C5DE (accent text on dark). The original kit (ivory, obsidian, champagne-gold, light and bold sans) is kept in assets/brand/logo-v1/ for reference only; do not use it.
- Logo kit (finished, do NOT redraw): assets/brand/logo/ holds the finished SVG logo set (Maison style, Midnight Platinum palette; its corner-bracket frame is kept from the original logo). Use it as is. Header: framesetu-wordmark.svg (light theme) and framesetu-wordmark-dark.svg (dark theme). Hero, social cards and the Open Graph image: framesetu-logo-primary(.svg, -dark.svg). Footer or about page: framesetu-logo-full(.svg, -dark.svg), whose descriptor reads "PHOTOGRAPHY • FILMS • BEAUTY • CREATIVE" (framesetu-logo-full-original-text.svg keeps the original wording without Beauty). Brackets for motion: framesetu-brackets.svg and framesetu-brackets-animated.svg (the bracket paths have ids bracket-tl and bracket-br so they can be animated; the letters are outlines). Mark and icons: framesetu-mark(.svg, -dark.svg), framesetu-app-icon.svg, favicon.svg, icons/favicon.ico, icons/apple-touch-icon.png, icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png. assets/brand/logo/README.md has the usage and clear-space rules. Milestone 1 wires these in (favicons, web manifest, header, theme switching, Open Graph image). Inline the wordmark SVG in the header so it takes the theme colors: letters use currentColor and the brackets use the bracket token (steel on light, platinum on dark); design/homepage-preview/Main.dc.html shows how. Header width about 190px on desktop and 148px on phones. The tagline sits in the hero copy, not in the header lockup.
- Brand name in text: FRAMESETU in capitals everywhere, in the logo and in running copy alike (owner's decision, 2026-12-20). The client typed "FrameSetu" in the About copy; that copy is seeded with FRAMESETU in its place (see 6A.3).
- Placeholders, all in one config file so the client can replace them later: domain framesetu.example, email hello@framesetu.example, phone and WhatsApp +91 00000 00000, legal entity name "FRAMESETU (placeholder)", social handles "@framesetu" (placeholder).

## 2. Vision, users and launch
- FRAMESETU must not feel like a directory where people search for service providers. It must feel like a creative discovery platform where customers find the right professionals through their work, style, quality and services.
- Customer journey: Discover, Explore, Get Inspired, Shortlist, Compare, Enquire, Receive Quotes, Connect.
- Users: customer (guest browsing, enquiries verified by mobile number, no password), creator (photographer, videographer, makeup artist, salon or parlour, studio), admin.
- Decisions already made: FRAMESETU is the platform only (many independent creators). Creators self-register at launch, and nothing they submit is public until an admin approves it. Launch region is Maharashtra, starting with Raigad and nearby. In production only real, approved creators appear.
- Brand and architecture must be ready for expansion across India and internationally, with future multi-language and multi-currency support.
- Monetization: free for creators at launch. Keep the data model ready for featured listings or subscriptions. No payments in the MVP.

## 3. Taxonomy and seed data (all admin-managed, no code change to extend)
- Categories and services (client draft; propose the final structure in the blueprint):
  1. Photography: Wedding, Pre-Wedding, Candid, Traditional, Portrait and Fashion, Product, Maternity and Baby, Event.
  2. Films and Videography: Wedding Cinematic Films, Pre-Wedding Films, Event Videography, Commercial Films, Drone Videography, Reels and Social Media Videos.
  3. Beauty and Makeup: Bridal Makeup, Engagement Makeup, Party Makeup, HD Makeup, Airbrush Makeup, Professional Makeup Artists, Hairstyling, Saree Draping.
  4. Salon and Beauty Services: Beauty Parlours, Hair Styling, Skin Care, Hair Treatments, Nail Art, Spa Services, Home Beauty Services.
- Overlaps to resolve: "Hairstyling" and "Hair Styling" appear twice; "Professional Makeup Artists" and "Beauty Parlours" are creator types; "Home Beauty Services" is a delivery mode; "HD" and "Airbrush" are both services and styles. Recommended model: each service has one primary category; creator type (individual, studio, salon or parlour), delivery mode (studio, on-location, home visit) and style are separate dimensions.
- Styles, per category, controlled vocabulary managed by admin, never free-text tags. Photography and Films: Cinematic, Traditional, Candid, Editorial, Minimal, Luxury, Creative, Natural. Beauty: Natural Makeup, Glam Makeup, HD Bridal, Airbrush, Traditional Bridal, Minimal Bridal.
- Occasions (starter list for approval, localized in Marathi and Hindi later; confirm local names with the client): Wedding, Engagement (Sakharpuda), Haldi, Mehendi, Sangeet, Reception, Pre-wedding shoot, Maternity and baby shower (Dohale Jevan), Newborn, Birthday, Anniversary, Corporate event, Product or brand shoot, Fashion or portfolio shoot, Festival and community event.
- Locations: a flexible hierarchy (country, state, region or district, city or area). A city may span districts, so do not force a strict administrative tree and do not assert boundaries; the client verifies the data. Starter seed, all editable by admin: India, Maharashtra; Raigad (Alibag, Panvel, Kharghar, Pen, Karjat, Khopoli, Roha, Mahad, Murud, Uran, Mangaon, Shrivardhan, Matheran); nearby: Mumbai, Navi Mumbai, Thane, Palghar, Pune, Satara, Ratnagiri. Creators list the areas they serve.
- Visibility rule: a category or location with fewer than N approved creators is hidden from the public (N is configurable, default 3) so visitors never see an empty page.
- Demo data: for development and staging only, seed 3 clearly flagged demo creators per category with license-safe or neutral placeholder imagery. See section 9.

## 4. Features by phase
Principle: launch the discovery and enquiry experience that makes FRAMESETU different, and defer the heavy payment and analytics machinery.
Phase 1, MVP:
1. Home: visually powerful hero, smart search bar, category sections, large portfolio showcase, featured and verified creators, popular locations, inspiration and discovery section, a clear "Join as a Creator" option.
2. Smart search: one box that understands service, style and place together (for example "bridal makeup Alibag"), typeahead grouped by services, styles, creators and locations, typo tolerance, filters for category, service, style, occasion, location, budget and availability, and sorting.
3. Discover by Style: browse every category by style with visual examples that lead to matching creators.
4. Visual discovery: an image-led feed of approved work. Tapping an image opens it and leads directly to the creator behind it and their other work in the same style. Filters live in the URL.
5. Creator profiles, SEO-friendly: profile photo, cover, business name, about, services, portfolio images and videos organised as albums (shoot name, place, occasion, style), packages and starting prices, location and service areas, experience, languages, availability, reviews, enquiry button, WhatsApp contact only with the creator's consent. Makeup artists get before/after pairs. Salons get a service menu with prices and appointment preferences. A "Report profile" and "Report image" control.
6. Shortlist and compare up to 3, no login: portfolio, services, starting price, packages, experience, location, verified reviews, availability.
7. Smart enquiry: "Get a Quote" and "Check Availability" open a category-specific form defined as data. Base fields: full name, mobile number, service required, event or project type, event location, event date, approximate budget, preferred style, additional requirements. Wedding photography asks about dates and coverage; makeup asks for makeup type, date, location and home-service preference; salons take appointment-style enquiries.
8. Multi-creator enquiry: one enquiry to up to 3 selected creators, each receiving it separately.
9. Creator self-registration and dashboard (lean): mobile OTP sign-up, onboarding wizard, profile, services and packages, portfolio albums with moderation, service areas and simple availability (weekly hours plus blocked dates), enquiry inbox (accept or reject, send a custom quote, update status), notification settings and WhatsApp-contact consent. The same editors are reused by admin, scoped by role.
10. Customer tracking: "My enquiries" through the verified mobile number or a secure link, with each creator's status and quote and a side-by-side comparison of offers.
11. Admin panel: creator approvals, verification workflow, categories, services, styles, occasions, locations, profiles, portfolios and moderation, reports, enquiries, reviews, user management, basic analytics (visits, searches, profile views, enquiries, response rate, creators per category and location).
12. Legal and trust pages: Terms, Privacy, Cookie notice, Trust and Verification, Report and Takedown, Contact, FAQ.
13. About page (new in v7): /about, five sections in a fixed order built from the client's copy, a founders section with three profile cards that can later gain a written story, all driven by content files rather than hard-coded text. Full specification in section 6A; its design (Layout A, chosen by the owner) is in the homepage preview.
Phase 2: verified reviews (invite only after a creator marks an enquiry completed and the customer confirms; admin moderation); WhatsApp Business API notifications; richer analytics for admin and creators; public response-time stats; map view; saved searches.
Phase 3: live Marathi, Hindi and multi-currency; expansion and landing pages at scale; featured listings or subscriptions; deposits and online payments; in-app chat; visual similarity search; a PWA or app; document-backed verification workflows.
Out of scope unless asked: escrow and commission, a second-shooter gig board, customer passwords.

## 5. Enquiry, contact and trust policies (decided; challenge in the blueprint only with a reason)
5.1 Delivery to creators: the creator dashboard inbox is the source of truth. Every enquiry also triggers an email, and a WhatsApp tap-to-open message (a wa.me link with a prefilled text, no paid API) is offered where the creator has consented. No SMS other than OTP. Move to official WhatsApp Business API notifications in Phase 2, once volume justifies the cost and Meta approval.
5.2 Mobile OTP for customers: required before an enquiry is sent, behind a feature flag that defaults to on. The verified number is remembered on that device for 30 days and also lets customers reopen "My enquiries" without a password. Evaluate OTP providers for cost and India compliance (SMS in India needs DLT registration; a WhatsApp OTP is an alternative) and ask me before choosing a paid one. If no provider is ready at launch, fall back to email verification plus a bot challenge and rate limits.
5.3 Contact disclosure: the consent checkbox names the creators who will receive the enquiry. Creators first see the event details, the customer's first name and area. The customer's full name, phone and WhatsApp unlock when the creator accepts. Creators see that the enquiry went to N creators, never who or what they quoted. Store the consent text version, time and recipients.
5.4 Response rules: at most 3 creators per enquiry; a daily cap per mobile number; duplicate detection. Creators are reminded at 12 and 24 hours; an unanswered enquiry expires after 72 hours and the customer is told and can resend to others. When the customer picks a creator, the others receive a courteous "closed" notice. A quote carries a validity date.
5.5 What "Verified" means: three levels, with the method and date recorded and a public Trust page.
 - Listed: the creator is approved by an admin. Mobile number verified by OTP, email verified, a real person or business, categories match the portfolio, minimum portfolio size met (default 8 items), rights declaration accepted.
 - Verified: additionally an admin has checked (a) identity against one government photo ID that is not an Aadhaar number (accept PAN, passport, driving licence or voter ID; never collect or store Aadhaar numbers; get legal advice), (b) ownership of the portfolio, by a live video call or by the creator supplying originals or behind-the-scenes files for 3 randomly chosen items, plus a reverse-image search by the admin because stolen portfolios are the main fraud in this field, (c) a real business presence: a studio or salon address check by photo, video or visit where applicable, and (d) one past-client reference. ID documents sit in a private store with restricted access and are deleted after the check, keeping only the record of the check.
 - Later, earned: "Top rated" from genuine reviews.
 Verified status is re-checked every 12 months and can be revoked. The badge says "Identity and work verified", never "quality guaranteed".
5.6 Creator onboarding: mobile OTP sign-up; type and categories; profile; services and packages; portfolio of at least 8 items with style, occasion and place per album; rights and consent declaration (own work, consent from people shown); submit; status moves draft, pending, approved or rejected with reasons. Admin review target: 2 working days. Optional verification request after approval. One account per mobile number; rate limits on sign-up and upload.

## 6. Design and experience
- Premium editorial look: minimal, elegant, modern, mobile-friendly; high-quality imagery, clean typography, smooth navigation, subtle animation. No generic templates, unnecessary animation or crowded layouts. The "wow" comes from the discovery experience itself, and motion only supports it.
- Homepage design preview (the owner has reviewed it; changes will be listed here if any: [FILL: approved as is, or list changes. Default: approved as is]): design/homepage-preview/ holds desktop-light.png, desktop-dark.png and mobile-light.png (full-page screenshots), Main.dc.html (its source) and standalone-preview.html (opens in a browser, switches device, theme, type pairing, style and shortlist). Treat it as the visual direction for layout, hierarchy, tone and interactions. It is built mobile-first: on phones the hero image is full-bleed with the search bar overlapping its bottom edge, style and popular chips are single swipeable rows, categories are a 2x2 grid, the feed shows six tiles then "See all work", creator and trust cards swipe sideways, and a bottom tab bar sits under the shortlist tray. Section order: hero, inspiration feed, categories, discover by style, featured creators, popular locations, how it works with the adaptive enquiry card, trust levels, Join as a Creator, footer. Other ideas to keep: dual themes, a stacked, swipeable deck of framed style cards in the hero (cards beneath peek out below the top one; viewfinder corners and a frame counter on the top card), image-tile "Popular locations" (a staggered five-column grid of scene tiles with a Raigad/Nearby switch, hover brackets and a "Browse creators" reveal, and a two-row swipe rail on phones), creator cards with the "Identity and work verified" badge, and the shortlist tray (up to 3) with compare. Its images are placeholder gradients, its names and prices are placeholders ("Sample creator 01", "from ₹ [price]"), and its headline and other copy are drafts. Do not copy its code; rebuild it properly in the real stack, and improve on it where you can, showing at most 2 options for any change. The preview now also holds a draft design of the About page (Layout A chosen by the owner, section 6A) and carries the About link in its header, phone menu and footer.
- Brand motif, "The Frame": the platinum viewfinder brackets appear in hover frames, active cards, focus states, the shortlist tray, section transitions and the image-to-creator transition, without being overdone.
- Dual themes with a smooth switcher (palette decided by the owner: Midnight Platinum): Light Editorial (default; cloud #F5F6F8 surface, ink #0A1224 type, platinum accents) and Dark Studio (midnight #0A1226 surface, #F1F4FA text, platinum and mist for cinematic portfolio viewing). Tokens (light / dark): surface #F5F6F8 / #0A1226, second surface #E9ECF1 / #101A34, text #0A1224 / #F1F4FA, muted text #4D5870 / #A5AFC4, card #FFFFFF / #0E1730, accent text #46557A / #B9C5DE, brackets #7C89A6 / #9FABC2. Contrast rule: the bracket and fill accent is decorative only (steel on cloud is 3.2:1, platinum on cloud only 2.1:1), so never use it for small text; use the accent-text token for text (slate on cloud 6.8:1, mist on midnight 10.7:1). All text tokens are at least 4.5:1 in both themes.
- Typography (decided by the owner: Type B): Cormorant Garamond for headlines, weight 500, with italic for emphasis, set about 10% larger than a typical serif because of its small x-height; Montserrat for text, buttons and labels, which is also the face of the logo's own small text. Keep uppercase wide-tracked labels that echo the logo. Use the headline face only at 26px and above (its hairlines are too thin below that). The preview still carries a switch to the alternative (Type A, Instrument Serif with Jost), only for comparison; build Type B. Self-host fonts. Check Devanagari support for Marathi and Hindi (Cormorant Garamond has none, so pair it with a Devanagari serif such as Tiro Devanagari or Noto Serif Devanagari when Marathi or Hindi go live; Montserrat has none either, so use Noto Sans Devanagari). Strict spacing rhythm (8px base), defined type scale, 12-column grid.
- Hero: the preview's right side is a stacked card deck (one card per style, mixing photography, films, beauty and salon) that should feel like a physical stack, and it shuffles. The cards are large, rounded (about 28px), full-bleed art with NO inner frame, brackets or borders drawn inside them. The top card carries a dark-glass category chip with a platinum dot, a "03 / 08" counter, a small "Style" label, the style name in the serif, two glass pills (the kind of work and a pin plus the town) and a round arrow button. The cards beneath are fanned like a hand of cards: the next one tilts about 4 degrees to the left and sits a little lower, the one after tilts about 4 degrees to the right and lower again, each smaller than the one above, so their edges, corners and colours clearly show at the sides and bottom (the way the LensBros stack does, redrawn in our own look). Cards underneath are dimmed slightly, never faded to a blank box, and carry no caption. The top card follows the finger one-to-one and tilts about its bottom edge. Swiping or dragging in EITHER direction flings the top card away that way and brings up a random next style; the order is a shuffled queue that is reshuffled whenever it runs low, so the same style never appears twice in a row or twice in the visible stack, and the visitor sees a different order on every swipe and on every page load. A Previous button returns to the style just dismissed (it flies back in from the side it left, and is disabled at the start), a Next style button throws the top card away to the left, a tick row jumps to a chosen style, and the keyboard arrows throw the card left or right. A release past about a fifth of the card width, or a quick flick, commits the move; otherwise the card springs back with a small overshoot. Build it with real pointer events (updates throttled to animation frames), eased motion, prefers-reduced-motion support and carousel semantics (a labelled region, a live status line, only the top card focusable). In the blueprint show its mobile and widescreen treatment and at most one alternative. A smart search bar is required, but do not copy the reference sites' hero of two text fields and a button. The search suggestions must always sit above the deck. Never clip the cards' shadows into a visible box: do not clip vertically, keep every shadow soft and low-contrast, and give only the top card a deep one. On tablet and phone clip the horizontal axis at the deck edge; on desktop let a flung card leave the deck and fade out rather than being cut off mid-page. The stack must look right in both Light Editorial and Dark Studio (the dimming is a light ink tint and each card keeps its own colours).
- Mobile first at 375-430px for one-handed use: bottom navigation or sticky action bar, swipeable image feed, bottom sheets for filters and the enquiry flow, a persistent shortlist tray (up to 3), 44px tap targets, safe-area insets, dvh/svh, 16px form text, no hover-only interactions.
- Widescreen: re-compose at 768, 1024, 1280, 1440 and 1920px and above with asymmetric editorial grids, split-screen showcases, generous negative space and hover-reveal previews. Do not stretch the mobile layout.
- Motion: smooth scroll on desktop only (Lenis by default), native scroll on phones; animate transform and opacity first; clip-path only for reveals and measured on a mid-range Android; respect prefers-reduced-motion; content visible by default. Priority when things conflict: usable, then fast, then beautiful, then flashy.

## 6A. About page and founders (new in v7)
The client has supplied the structure and copy for an About page, plus the names, roles and short introductions of the three founders. Source of truth: inputs/item-07-about-and-founders.md; Appendix A at the end of this prompt reproduces it verbatim. The homepage preview now also holds a first design of the About page as two layout options, Layout A and Layout B (the "Our Story" switch in its preview bar, then the layout switch; screenshots about-layout-a-*.png and about-layout-b-*.png in design/homepage-preview/). The owner has chosen Layout A. It is a draft built with placeholders, so build from it as the visual direction (as with the homepage), follow the rules below, and where the draft and a rule disagree the rule wins. Layout B stays in the preview only as a fallback; do not build it unless I ask. Everything here is decided unless marked "proposed" or listed in 6A.9.

**6A.1 Route, navigation and scope**
- The page lives at /about (locale-prefixed like every route). A founder who has a written story may also get /about/[slug] (6A.5).
- Navigation label: "Our Story" (owner's decision, 2026-12-20), in the header nav, the phone menu and the footer (the preview's "Platform" column). The route stays /about, and the page is still called the About page in code, file names and structured data. Do not add it to the phone bottom tab bar; its four slots are task tabs. The preview carries the link in all three places. Its header nav is a row with a minimum width of 385px (widened by hand to fit Type B) and already overflowed at 1024px with five links, so with six (the sixth, "Our Story", is the longest) the preview tightens the gaps below 1290px and folds the nav into the menu button below 1210px. Keep that behaviour in the build: collapse the nav at the breakpoint where it fails instead of shrinking the type. The header and footer links go live in the same milestone as the page, so no link ever points at a missing page.
- Exactly five sections, in the order of 6A.2. Add nothing else: no statistics, timeline, awards, press logos, extra team members, testimonials or call-to-action band (the header and footer already carry "Join as a Creator") unless the client asks.

**6A.2 The five sections** (the words are exactly those in Appendix A; small uppercase eyebrows carry the labels, the headlines are the headings)
1. Our Story. Headline "Bringing Stories Together." (the page's h1), the line "A simple idea. Three friends. One vision.", then three paragraphs. Image: one large, high-quality team or photography-related background image (slot about.story.background), with the headline and the line over it on a scrim and the three paragraphs below it (6A.4).
2. The Beginning. Label "The Beginning – How FRAMESETU Started", headline "It Started With An Idea.", then four paragraphs. Image: a candid photograph of the founders discussing or working together (slot about.beginning.candid).
3. Our Vision. Headline "More Than Just A Platform.", two paragraphs, then three key points in this order, each a title with one line: Discover, Connect, Create Memories.
4. Meet The Founders. Headline "The People Behind FRAMESETU.", the line "Three friends. Different perspectives. One shared vision.", three individual profile cards (photograph, full name, designation or role, short introduction; 6A.5), one group photograph of all three founders (slot about.founders.group), and the closing line "Three Different Strengths. One Shared Vision.". Order of the cards: Vijay More, Bharat Thakre, Nishant Sapkal, as the client listed them. For now each card shows photograph, name, role and the short introduction; the individual biographies come later.
5. What We Believe. Three statements in a clean, minimal layout, typography only and no photographs: People First, Creativity Matters, Built Together, each with its one sentence.

**6A.3 Copy and brand-text rules**
- The client's copy is final until the client says otherwise. Do not reword, shorten, merge, "improve", or change punctuation or capital letters (headlines keep their capitals and full stops). If something reads badly or contradicts the rest of the brief, list it for me; do not fix it. Exactly three owner-approved changes were made on 2026-12-20: the brand name is written FRAMESETU in capitals wherever the client typed "FrameSetu" (case only), the founders' surnames are capitalised, and the second founder's role is shown on two lines. Appendix A keeps the client's typing; the seeded content files may differ from it in those three ways and no other (a test checks this).
- Brand name in text (owner's decision, 2026-12-20): FRAMESETU in capitals everywhere, in the logo and wordmark and in running copy alike: every sentence of the About copy, the page title and description, structured data, the Open Graph image and the legal-entity placeholder. The client typed "FrameSetu" in the About copy; seed the content files with FRAMESETU in its place (case only) and leave Appendix A as sent. Do not mix the two spellings.
- Founders (spelling and roles confirmed by the owner on 2026-12-20): Vijay More, Founder & CEO; Bharat Thakre, Co-Founder, with the focus "Photography & Creator Partnerships" shown on its own second line; Nishant Sapkal, Co-Founder & CTO. The client had typed the second and third surnames in lower case ("Bharat thakre", "Nishant sapkal"); the capitals above are the confirmed spelling. Appendix A keeps the client's typing untouched.
- All copy lives in content files (6A.5), never in components.
- Invent nothing: no biographies, ages, history, education, achievements, quotes, founding year, statistics or claims about the founders or the company beyond the client's text. The role lines and short introductions are all that exists until the client sends the biographies.

**6A.4 Design rules**
- Reuse the approved look; do not invent a second one. Use the Midnight Platinum tokens and both themes from section 6 (Light Editorial default, Dark Studio, both complete), Cormorant Garamond (weight 500, one word in italic for emphasis as the homepage does, never below 26px) with Montserrat for text and labels, the wide-tracked uppercase eyebrow, the 8px rhythm and the 12-column grid. Cards are sharp-edged like the preview's creator and trust cards: 3px radius, hairline border, no pills, no round buttons, no deep shadows. The viewfinder brackets appear sparingly (the corners of the opening image, the founder photo frames on hover and keyboard focus). The preview's founder card follows the creator card (its "N° 01" label and bracket corners).
- Mobile first at 375-430px: one column, 16px body text, 44px tap targets, safe-area insets, 60 to 70 characters per line. Founders on phones (Layout A): a vertical stack, so every introduction is visible and a later "Read story" control has room; a swipe rail like the creator cards was the alternative (Layout B). Widescreen (768, 1024, 1280, 1440, 1920 and above) is re-composed, not stretched. Layout A on widescreen: an edge-to-edge opening image with the text block set on a column of the 12-column grid; The Beginning as a split with the candid photograph against the text on an asymmetric grid; the three vision points as three columns; three founder cards in a row with the group photograph as a wide band; the three beliefs as three hairline-separated columns.
- Contrast over the large image. All text is at least 4.5:1 in both themes (the text tokens already are). Text on the Our Story image sits on a scrim made in CSS and never baked into the file: a midnight (#0A1226) gradient, strongest behind the text, over a solid midnight background colour so the text stays readable if the image fails to load; the text is the light token #F1F4FA (16.9:1 on midnight). Check the worst case, not the average: test with a very bright photograph and a very dark one, on a 375px phone and at 1920px, and keep text off faces. The band looks the same in both themes; the sections around it follow the theme and alternate surface and second surface for rhythm.
- Motion is gentle: one fade-and-rise reveal per block (transform and opacity only), and optionally the animated brackets drawing in once on the opening band. No parallax, video, autoplay, scroll-jacking, looping or per-letter animation. prefers-reduced-motion turns all of it off, and the content is visible without JavaScript.
- Performance: the opening image is the likely LCP element, so give it responsive AVIF/WebP sources sized for the phone (a phone never downloads the desktop image), a blur placeholder and priority loading. Every other image is lazy. The page keeps the budget in section 10.
- The full logo lockup (framesetu-logo-full, minimum width 600px) may appear on the page on a plain surface, never over a photograph. Optional.
- Layout (decided by the owner: Layout A). Layout A: a full-bleed opening image with the headline on a scrim and the paragraphs below it; The Beginning as a split with the candid photograph; the vision points as three columns; the founders as three cards (a vertical stack on phones, so every introduction is visible) with the group photograph beside the closing line; the beliefs as three columns. It keeps the client's request for text over one large background image and shows all three introductions on a phone, and its scrim held up against a pure-white test photograph (light text 10.5:1 on desktop and 12.8:1 on phone, mist text 6.6:1 and 8.1:1). Layout B, not chosen, is the fallback if the real photograph turns out too busy for a scrim: a half-bleed split opening with the text on the surface and the image on the right half (so no text sits over a photograph), the candid photograph above a narrow text column, the vision points as rows, the group photograph first and then the founders as a swipe rail on phones, and the beliefs as large rows on a midnight band. In the blueprint show Layout A on phone and widescreen, name anything you would improve (at most 2 options for any one change, with a recommendation), and show how it looks while photographs are missing (6A.6).

**6A.5 Content model and the founders' stories**
- Typed content modules validated with Zod at build, keyed by locale (English now; Marathi and Hindi slot in later per section 7). Components receive typed props and contain no About copy. Proposed shape, to adapt in the blueprint:
```ts
type Locale = "en" | "mr" | "hi";
type Localized<T> = { en: T } & Partial<Record<Exclude<Locale, "en">, T>>;

type ImageSlot = {
  slotId: string;                    // e.g. "about.founders.vijay-more.photo"; also the key in PLACEHOLDERS.md
  status: "placeholder" | "real";
  src?: string;                      // required when status is "real"
  alt?: Localized<string>;           // required when status is "real"
  width?: number; height?: number;
  focal?: { x: number; y: number };  // 0 to 1, so every crop keeps the faces
  consentOn?: string;                // ISO date; required when status is "real" and the image shows a person
  credit?: string;                   // shown only if the photographer asks
};

type Founder = {
  slug: string;                      // "vijay-more"; stable; used by /about/[slug]
  order: number;
  name: string;                      // "Vijay More"
  roleTitle: Localized<string>;      // "Founder & CEO"
  roleFocus?: Localized<string>;     // "Photography & Creator Partnerships"
  intro: Localized<string>;          // the short introduction shown on the card
  bio?: Localized<string[]>;         // paragraphs, added later; absent means no "Read story" control
  photo: ImageSlot;                  // 4:5 portrait
  links?: { type: "linkedin" | "instagram" | "website"; url: string }[];  // only if the founder wants them shown
  approved: boolean;                 // set by the owner; production shows only approved founders
};

type AboutContent = {
  seo: { title: Localized<string>; description: Localized<string> };
  story: { label: Localized<string>; headline: Localized<string>; subline: Localized<string>;
           paragraphs: Localized<string[]>; background: ImageSlot };
  beginning: { label: Localized<string>; headline: Localized<string>;
               paragraphs: Localized<string[]>; candid: ImageSlot };
  vision: { label: Localized<string>; headline: Localized<string>; paragraphs: Localized<string[]>;
            points: { title: Localized<string>; text: Localized<string> }[] };
  founders: { label: Localized<string>; headline: Localized<string>; subline: Localized<string>;
              closingLine: Localized<string>; groupPhoto: ImageSlot; people: Founder[] };
  beliefs: { label: Localized<string>; items: { title: Localized<string>; text: Localized<string> }[] };
};
```
- Seed these files from Appendix A, word for word, with only the three owner-approved changes in 6A.3. The client wrote the second founder's role as one line with a pipe; roleTitle and roleFocus keep the same words split at the pipe, and the card shows them on two lines (6A.9).
- Founders are data. Adding, removing or reordering a founder is a content change, never a code change. The layout holds for 1 to 4 founders (3 now); a test renders the page from fixtures with long names, long roles, a missing photograph, and with and without a bio.
- The card shows photograph, name, role and the short introduction. The long story is added later without redesign: when bio is present the card shows a "Read story" control, and when it is absent there is no control, no disabled button and no "coming soon" text, and the card still looks finished.
- "Read story" opens either (a) a dedicated page, /about/[slug]: server-rendered, indexable, shareable, works without JavaScript, generated only for founders who have a bio (404 and absent from the sitemap otherwise); or (b) a drawer, a bottom sheet on phones, with a focus trap. Compare them in the blueprint; proposed: (a), with (b) as the alternative.
- The links row (LinkedIn, Instagram, website) is part of the founder card (decided by the owner, 2026-12-20: social links, yes). It renders only for a founder who has supplied links, each with a visible label and a 44px tap target. No addresses have been supplied yet, so none show at launch; they arrive with the photographs. Never guess or search for a profile address. The preview shows the row in its "+ Links" state.
- Publishing gate: the production build renders and indexes only founders with approved: true. On 2026-12-20 the owner confirmed the spelling, the roles and that the three founders agree to be public, so seed all three records with approved: true. Their photographs are still placeholders (6A.6), and a photograph goes public only with its own consent date. In development and staging a record with approved: false renders with a visible "Unconfirmed" label; if a founder later withdraws, set approved to false. Publish nothing about the founders beyond what Appendix A says.
- No admin screen for the About page in the MVP unless asked. Keep the records shaped so they can move to a database table or a CMS collection later (slug unique and stable).

**6A.6 Photographs, placeholders and consent**
- Image slots and recommended specs to send the client:

| Slot id | What | Ratio | Minimum size | Notes |
|---|---|---|---|---|
| about.story.background | one large, high-quality team or photography-related image | 16:9 landscape | 2560 x 1440 px | keep key subjects in the middle 60% so the same master crops to about 4:5 on phones; light areas will sit under the scrim |
| about.beginning.candid | the founders discussing or working together | 3:2 landscape | 2400 x 1600 px | natural and unposed; faces away from the edges |
| about.founders.vijay-more.photo, about.founders.bharat-thakre.photo, about.founders.nishant-sapkal.photo | individual professional portraits | 4:5 portrait | 1600 x 2000 px | head and shoulders; the same framing, background and light for all three so the cards match |
| about.founders.group | all three founders together | 3:2 landscape | 2400 x 1600 px | all faces inside the middle 70% so phone crops keep everyone |

- Files: originals as JPEG (sRGB) or PNG, not screenshots or messaging-app copies (those are heavily compressed), up to about 10 MB each, with no text, logo, filter or watermark baked in. The image pipeline in section 7 makes the AVIF/WebP sizes; each record keeps a focal point so crops keep the faces.
- Consent: before a real photograph goes in, every person shown agrees to appear on the public site with their name and role, and whoever owns the photograph agrees to its use. Record the date in consentOn; the messages stay with the owner, not in the repository.
- Placeholders (decided): the photographs are not supplied yet, so every slot starts as a clearly flagged neutral placeholder. Founder portraits: a flat tile in the second-surface token with the initials (VM, BT, NS) in the headline face in the accent-text token, optionally with the viewfinder brackets. Candid and group photographs: the same neutral tile frame, no figures. Background: a plain midnight gradient with the brackets. Never use stock photographs, AI-generated faces, silhouettes of real-looking people or another person's photograph in place of a founder, and do not reuse the preview's warm gradients for people (they stand in for work samples, and a person must never be represented by something that looks like a photograph). A license-safe photograph with no people may stand in for the background during design review only, recorded in PLACEHOLDERS.md with source and license, and only if it does not suggest that it shows the team.
- In development and staging every placeholder slot carries a small visible "Placeholder photo" label. In production nothing says "placeholder" and nothing pretends to be a photograph: portraits show the plain initials tile, the candid and group frames are left out until a real photograph exists, and the background falls back to the plain midnight band. The production build prints every About slot still on a placeholder.
- PLACEHOLDERS.md: add one row per slot above (slot id, current stand-in, ratio and minimum size, who supplies it, consent recorded yes or no with the date, alt text written yes or no) and one row per open text item (the founders' biographies and the founders' social link addresses). That file is the single list to clear before the About page goes live.
- Alt text: every photograph has alt text, written once the photograph exists and supplied or approved by the client; plain words describing what is visible (for a portrait at least "Portrait of <name>"), never a file name or "image of". Initials tiles are decorative because the name is in the heading.

**6A.7 SEO and structure**
- Headings: one h1, the Our Story headline "Bringing Stories Together.". The other section headlines are h2 in page order (It Started With An Idea. / More Than Just A Platform. / The People Behind FRAMESETU. / What We Believe), and h3 is used for the three vision-point titles, the founder names and the three belief titles. The small uppercase labels are paragraphs, not headings. No skipped levels; each section is a labelled region; the founders are a list; the closing line is a paragraph.
- Title and meta description, using only the client's own words and facts (FRAMESETU in capitals, 6A.3). Option A (photography-first, matches the client's story, which the owner decided on 2026-12-20 to keep as written): title "Our Story – Bringing Stories Together | FRAMESETU" (49 characters), description "FRAMESETU began with three friends and a simple idea: help photographers and customers find each other. Meet the founders and see what we believe." (146). Option B (only if the client later broadens the story to films, beauty and salons): title "Our Story – The People Behind the Platform | FRAMESETU" (54), description "FRAMESETU is a creative discovery platform launching in Raigad, Maharashtra. Meet the three friends behind it and what we believe." (130).
- /about is indexable with a canonical URL and is in the sitemap. Open Graph title and description are the same; the Open Graph image is the logo card from the kit, not the group photograph, until a real, consented photograph exists and the owner approves it.
- JSON-LD: the site-wide Organization (section 7) gets "founder" Person entries (name; jobTitle from roleTitle and roleFocus joined by a comma; url of /about/[slug] when that page exists), since the owner confirmed the names, roles and public listing on 2026-12-20, but only for records with approved: true. A Person image only for a real, consented photograph; sameAs only for the social links a founder has supplied. Organization name: "FRAMESETU". Optionally type /about as AboutPage with the Organization as mainEntity. Do not add a founding date, address, employee count, awards or ratings; none were supplied.
- /about/[slug], when it exists: the h1 is the founder's name, Person JSON-LD follows the same condition, title "{name}, {role} | FRAMESETU".

**6A.8 Milestone (proposed)**
Build the About page in M2 (discovery), the milestone that builds the public pages (home, category, style and location pages, the visual feed, public creator profiles). Why: (1) the About link in the header and footer should go live alongside the other public pages it sits next to; (2) it needs only the design system and themes from M1, no data model, login or enquiry logic, so it is low risk; (3) it exercises on one small page what M2's other pages also need: locale-keyed content files, the image pipeline with focal points and blur placeholders, page metadata and JSON-LD; (4) the photographs take time, and starting in M2 gives the client M1's duration to supply them; (5) M5 is the heaviest milestone and already carries the legal pages, so putting a page with no dependencies there would only delay it. If M2 is too large, build About with the legal pages in M5 or as a short M2b, and tell me. Either way, never ship a navigation link to a page that does not exist yet.

**6A.9 Decisions recorded on 2026-12-20, and what is still open**
Decided by the owner (do not ask again):
1. Story scope: keep the client's text as written, photography-first at launch (title and description Option A).
2. Names: the spelling in 6A.3 is confirmed. The second role is shown on two lines.
3. The three founders agree to be public: names, roles and short introductions may go on the page and in structured data. Photographs only when real and consented.
4. Overlap of Our Story and The Beginning: keep both as supplied; revisit at design review once the real photographs are in.
5. Headings: use the first paste's form ("Meet The Founders", "The People Behind FRAMESETU." with the full stop), and show the full label "The Beginning – How FRAMESETU Started".
6. Brand name: FRAMESETU in capitals everywhere (6A.3).
7. Page name: "Our Story" as the navigation label; route /about; the first section keeps its label "Our Story".
8. Social links: yes, on the founder cards (6A.5).
Still open (the owner collects these; do not ask the client, and list them in PLACEHOLDERS.md):
- The photographs (background, candid, three portraits, group): the client supplies the official ones through the owner. Until then every slot is a flagged placeholder (6A.6). No date is set.
- The social link addresses and the founders' written stories.
The answers above were given by the owner. If a founder later objects, set that record's approved to false.

## 7. Architecture and data
- Rendering: server-rendered or statically generated pages with all content in the HTML. Profile, category, style and location pages are indexable. Never ship a client-only app that fills content after load.
- Database: relational, with row-level security, plus an object store for images. Suggested entities: users and roles; creators (type, status draft/pending/approved/rejected/suspended, verification level, verified_at, verified_method, consent flags); categories (tree); services; styles; occasions; locations; creator_services; packages; albums; portfolio_items (image, video or before/after pair, service, style, occasion, location, moderation status, alt text); availability; enquiry form definitions; enquiries; enquiry_recipients (sent, viewed, accepted, declined, quoted, booked, closed, expired); quotes; reviews; reports; consent_records; verification_checks; audit_log; notifications. Money as integer minor units with a currency code (default INR). User-facing text stored translatable. Category-specific forms stored as definitions and validated with shared schemas on client and server.
- Auth: creators and admins sign in with mobile OTP plus email; customers verify a mobile number; secure sessions; service keys never reach the client; least-privilege policies; an audit log for admin actions.
- Privacy: collect the minimum; document retention and deletion; honor deletion requests; review India's Digital Personal Data Protection Act and a grievance contact with a lawyer before launch.
- Abuse protection: rate limits, honeypot and bot check, OTP, duplicate-enquiry detection, a cap of 3 creators per enquiry, upload limits.
- Search: start with the database's full-text and fuzzy matching plus structured filters; keep the search layer replaceable.
- Images: upload, moderation queue, then optimized variants (AVIF/WebP, responsive sizes, blur placeholders) behind a CDN; every image has alt text, a creator, a style and a place (About-page photographs follow 6A.6 instead: alt text, focal point and consent date).
- URL map (proposed): / · /c/[category] · /c/[category]/[service] · /styles/[style] · /locations/[area] · /creators/[area]/[slug] · /discover (visual feed, filters in the URL) · /compare · /enquiry/[reference] · /join · /about · /about/[slug] (only for a founder with a written story, 6A.5) · /creator (dashboard) · /admin · legal pages. Category-by-location landing pages once supply exists.
- SEO: sitemap generated from the database; robots hiding private areas; canonical URLs; Open Graph; JSON-LD (Organization, with founder Person entries only under the conditions in 6A.7; WebSite, LocalBusiness or Service per creator, BeautySalon for salons, rating markup only when genuine reviews exist); noindex for thin, demo or unapproved profiles.
- Internationalisation: locale routing and translation files from day one even if only English ships first.

## 8. References
A. Architecture-only references, never for design: https://www.lensbros.co.in/ and https://photolancer-eta.vercel.app/ (two photographer marketplaces, studied with a real browser on public pages and their public files). Do NOT visit them for design. Do NOT reuse their layouts, section names or order, copy, colors, fonts (avoid Bricolage Grotesque and Plus Jakarta Sans), tile grids or hero patterns. One exception, decided by the owner after seeing screenshots of them: the owner wants two interaction patterns, (1) a grid of image tiles for popular locations and (2) a swipeable card deck whose neighbours peek. Both are already designed in FRAMESETU's own look in the homepage preview (frame brackets, scene art, type, colors); build those, never the references' visuals, photos, names or copy. In the blueprint list the functional patterns you adopted and confirm nothing visual or textual resembles them. Findings:
- Search: one site offers filters for genre, occasion (India-specific events), style and extras, hire type, budget bands, availability by date, verified-only, minimum rating, 5 sorts and grid, list and map views; the other makes the visitor choose a city first, offers "My location" and a neighbourhood filter, and has 4 sorts. Cards show starting price, name, experience, rating, tags and a primary action.
- Profiles: portfolios as albums (shoot name, photo count, place, occasion tag) with a report button on every image; a sticky box with "from" price, event date and "Request a quote"; services with duration, deliverables, travel fee and price; weekly availability; honest empty states.
- Visual discovery: each portfolio tile links to exactly one creator; one site's free-text hashtags are messy (typos, "cheap"), so use a controlled, moderated style vocabulary. The other's inspiration gallery was empty because only verified portfolios feed it: never launch a feed without enough real work.
- Trust: a verified badge after an identity, portfolio and reputation check; reviews only from completed bookings; separate customer, creator and admin areas hidden from search engines; a full legal page set; terms that state the platform is an intermediary and creators must hold image rights.
- Neither site has a working compare view or multi-creator enquiry (marketing claims only), so both are custom work here.
- Do not repeat: loading placeholders and zero ratings ("0.0 (0)") on live pages, empty galleries, legal text left as a template.
B. Design inspiration, ideas only, never layouts, code, assets or text. Open each, note what works, say what you will do differently: Maison MG https://www.maisonmg.events/en/ (cinematic opening, editorial motion, invitation-style enquiry); Paparazza https://cristinagottardi.com/paparazza/ (film-roll opening, photo wall, exposure-effect archive); Sparrow https://gosparrow.ca/ (scroll storytelling, transitions, micro-interactions, filterable projects); TrueKind via Codrops https://tympanus.net/codrops/2025/06/25/designing-truekind-a-skincare-brands-journey-through-moodboards-motion-and-meaning/ (SVG draw motions, hover and click micro-interactions); Deep Beauty https://www.deepbeautykikomilano.com/ (pacing of imagery and motion). Also browse Awwwards photography and beauty collections and Dribbble; awards for salons are rare, so borrow for beauty from cosmetics and skincare brands.

## 9. Honesty, demo data and content rules
- Never display fake reviews, unverified ratings, invented creators or invented statistics. A creator with no reviews shows "New", never "0.0 (0)". Reviews appear only from customers with a completed enquiry.
- Demo data: 3 flagged demo creators per category exist only in development and staging, carry a visible "Demo data" label, are noindex, and are removed by a purge command before production. Production refuses to create demo records. If the client views a deployed demo, label it clearly.
- Placeholder imagery must be license-safe or neutral tiles; record the source and license of every placeholder image in PLACEHOLDERS.md. People are never represented by stock photographs or AI-generated faces: the founder, candid and group photographs stay neutral placeholders until real, consented photographs arrive (6A.6).
- Show "starting from" and package prices only where creators provide them.
- Moderation: portfolio items enter a review queue before going public; reports go to an admin queue with a response target (default 2 working days).
- About page and founders: use the client's copy verbatim (Appendix A, with only the three owner-approved changes in 6A.3); invent no biography, history, achievement, statistic or quote; show only founders the owner has approved, and real photographs only after consent; keep every About placeholder and every open text item in PLACEHOLDERS.md (6A.3, 6A.5, 6A.6).

## 10. Tech and quality bar
- Stack: recommend the cleanest stack for easy deployment and top performance. Suggested fallback: Next.js App Router, TypeScript, Tailwind CSS, a Postgres database with row-level security and object storage, Zod, an i18n library, GSAP and Lenis for motion, hosted on Vercel.
- Performance budget: LCP 2.5s or less on a mid-range Android phone over 4G, CLS under 0.1, INP under 200ms, Lighthouse mobile 90+, 60fps scroll. Lean initial JavaScript; responsive images, lazy loading and blur placeholders on image-heavy pages.
- Accessibility: WCAG 2.2 AA, semantic HTML, full keyboard and ARIA support, focus traps in drawers and lightboxes, alt text, labelled fields, reduced-motion support.
- Security: row-level security, validated inputs, secrets only in environment variables, rate limiting, audit log, backups.
- Engineering: modular components, zero console errors, tests for enquiry, consent, OTP and permission logic, small commits, every environment variable documented.

## 11. Rules of engagement (strict)
1. Do NOT write or scaffold code yet. First open design/homepage-preview/ and the logo kit, and describe in two sentences what you see so I know you have seen them. Also read inputs/item-07-about-and-founders.md (Appendix A), open the About page in the preview (the "Our Story" switch, Layout A) and describe it in one line.
2. Step 1, clarify: ask me 5-6 sharp questions about anything still ambiguous. Do not ask about the About page: its decisions and the points still open are recorded in 6A.9. Do not re-ask what section 2, section 5 and section 6A already decide.
3. Step 2, blueprint: after I answer, present the stack and folder structure; the data model and URL map; the design-token system for both themes; mobile and desktop wireframes or flows for the home, discovery feed, creator profile, shortlist, compare, enquiry, creator onboarding, creator inbox and admin flows; the About page (6A: Layout A on phone and widescreen with any improvements you propose, the content model, how the founders' "Read story" control works, and how each image slot looks while its photograph is missing); the motion strategy and performance budget; two hero concepts with a recommendation; a risk list; and the milestone plan. Tell me if any milestone is too large for one pass and split it.
4. Proposed milestones: M1 foundations (integrate the finished logo kit, design system and themes built from the homepage preview, taxonomy, data model and flagged demo seed, roles and auth, i18n and currency readiness); M2 discovery (home, smart search, category, style and location pages, visual feed, public creator profiles with SEO, and the About page with its content files, proposed in 6A.8); M3 creator side (registration, onboarding wizard, profile, services, packages, portfolio and availability editors, submit for approval, moderation queue); M4 shortlist, compare and enquiry (category-specific forms, OTP, consent, single and multi-creator send, creator inbox with accept, reject, quote and status, customer tracking, email and WhatsApp tap-to-open, reminders and expiry); M5 admin, trust and launch (admin panel, verification workflow, reports, legal pages, basic analytics, SEO, accessibility and performance pass, staging, demo-data purge, production). Phase 2 and 3 start only after launch with real creators.
5. Step 3, build and verify incrementally: wait for my approval of the blueprint, then build one milestone at a time. After each, run lint, typecheck, tests and build yourself and never claim something works without running it. Share the exact local preview and test steps, what changed, what to check on a phone and on desktop, screenshots at the main breakpoints, and known issues.
6. Do not invent facts, creators, reviews, founder biographies or numbers. Use flagged placeholders and keep PLACEHOLDERS.md current.
7. Ask before adding paid services (OTP or WhatsApp providers, search, storage tiers), large dependencies, changing the stack, or deleting files.
8. For subjective choices (fonts, colors, hero), show at most 2 options and recommend one.

## Appendix A. Client copy for the About page and the founders (verbatim)
Source: inputs/item-07-about-and-founders.md, pasted by the client and saved on 2026-12-20. Use these words exactly; do not reword them. The brand name and the surnames are as the client typed them; the three owner-approved changes made when seeding the content files are listed in 6A.3. The lines about photographs and layout ("Use one large...", "Display these three key points", "Each card should include") are the client's instructions, summarised in 6A.2 and 6A.6.

```text
## Paste 1: About page structure and copy

1. Our Story –

Bringing Stories Together.

A simple idea. Three friends. One vision.

FrameSetu started with a simple observation: photographers often struggle to reach the right customers, while customers find it difficult to discover the right photographers for their needs.

We saw an opportunity to bring both sides together through one platform.

Our goal is to make discovering and connecting with photographers easier, more accessible and more meaningful.

Use one large, high-quality team or photography-related background image in this section.

2. The Beginning – How FrameSetu Started


It Started With An Idea.



Photography is more than just capturing pictures. It is about preserving memories, emotions and special moments.

We noticed a gap between talented photographers looking for opportunities and customers searching for the right photography professionals.

This inspired us to create FrameSetu – a platform designed to connect photographers with people who value their work.

What started as an idea among three friends is now taking shape as a shared vision.

Use a candid photograph of the founders discussing or working together.

3. Our Vision


More Than Just A Platform.


We want to build a platform where photographers can showcase their talent and customers can discover the right creative professionals with ease.

Our vision is to create meaningful connections and opportunities within the photography industry.

Display these three key points:

• Discover: Find the right photography professionals.
• Connect: Make communication between customers and photographers easier.
• Create Memories: Help people find the right professionals to capture their important moments.

4. Meet The Founders


The People Behind FrameSetu.

Three friends. Different perspectives. One shared vision.

Display all three founders in individual profile cards.

Each card should include:

• Individual professional photograph.
• Full name.
• Designation / Role.
• Short individual introduction.

For now, show the three founder profiles with their photographs, names and designations. Individual biographies will be provided and added later.

Please keep the profile layout flexible so that detailed individual stories can be added without redesigning the entire section.

Also include one group photograph of all three founders.

5. What We Believe

Display these three statements in a clean, minimal layout:

People First
We believe great connections create great experiences.

Creativity Matters
Every moment deserves to be captured beautifully.

Built Together
We believe better opportunities come from bringing people together.

## Paste 2: founders (names, roles, short introductions)

Meet the Founders

The People Behind FrameSetu

Vijay More
Founder & CEO

Leading the vision, business strategy, brand development and overall growth of FrameSetu.

Bharat thakre
Co-Founder | Photography & Creator Partnerships

Driving photographer relationships, creator onboarding and photography industry partnerships.


Nishant sapkal
Co-Founder & CTO

Leading technology, platform development and digital innovation at FrameSetu.

Three Different Strengths. One Shared Vision.
```
