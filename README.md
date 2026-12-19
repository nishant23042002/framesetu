# FRAMESETU

**Every Moment Deserves Its Frame.**

FRAMESETU is a creator-discovery platform: people looking for a photographer, film-maker, makeup artist or salon browse real work by style, shortlist up to three creators, compare them, and send one smart enquiry. It launches with approved professionals from **Raigad, Maharashtra** and nearby towns.

> **Status: design and brand phase. There is no application code yet.** This repository holds the project brief, the build prompts, the brand kit and the approved homepage design direction. The build itself is the next step.

## What the platform does

- Discovery by **style** (not only by category), starting from the work: photography, films, beauty and makeup, salon and beauty.
- **Shortlist** up to 3 creators, **compare**, then send **one enquiry** to up to 3 creators; the enquiry form adapts to the kind of work.
- **Creator self-registration** with a profile, services and packages, portfolio albums, service areas and an enquiry inbox. Nothing is public until an admin approves it.
- A **trust ladder**: Listed (admin-approved) → Verified (identity and work checked) → later Top rated (genuine reviews).
- Location pages, SEO profile pages, mobile-first, built to add Marathi and Hindi later.

Planned stack (per the master prompt): Next.js App Router, TypeScript, Tailwind CSS, Postgres.

## Repository layout

```
.
├── README.md                  this file
├── BRIEF.md                   running project brief: decisions, scope, milestones, references
├── prompts/                   master build prompts. Current: 07 (v6 plus the About page and founders). 00 to 06 are superseded, kept for history
├── inputs/                    the owner's and client's inputs, verbatim (item 4 prompt, item 6 client notes, item 7 About-page and founder copy)
├── drafts/                    messages for the owner to send (the photograph and social-link request for the Our Story page); none has been sent
├── assets/brand/
│   ├── logo/                  CURRENT logo kit: Maison style, Midnight Platinum (SVG, PNG, icons, preview, build scripts)
│   ├── logo-v1/               the original kit (champagne-gold brackets, light and bold sans), kept for reference
│   ├── logo-concepts/         the four logo styles and five colour themes compared before the choice
│   └── logo-original.jpg      the client's original logo file
└── design/homepage-preview/   homepage and About page design direction (source, standalone viewer, screenshots)
```

Start with `BRIEF.md`, then `prompts/07-master-prompt-v7-platform.md`.

## Brand

- **Logo:** *Maison*. Wide-tracked Cormorant Garamond capitals, a lighter FRAME beside a heavier SETU, over a hairline with a small diamond, inside the original viewfinder corner brackets. Usage rules, sizes and Next.js wiring notes are in [`assets/brand/logo/README.md`](assets/brand/logo/README.md).
- **Theme:** *Midnight Platinum*, with a Light Editorial and a Dark Studio mode. Text and accent text are at least 4.5:1 in both.

  | Name | Hex | Use |
  |---|---|---|
  | Midnight | `#0A1226` | Dark surface, app-icon tile |
  | Ink | `#0A1224` | Text on light |
  | Cloud | `#F5F6F8` | Light surface |
  | Slate | `#46557A` | Accent text on light |
  | Mist | `#B9C5DE` | Accent text on dark |
  | Steel / Platinum | `#7C89A6` / `#9FABC2` | Brackets on light / on dark |

- **Type:** Cormorant Garamond for headlines, Montserrat for text and labels. Devanagari fonts are a later task.

## Homepage design preview

`design/homepage-preview/` is the approved direction for layout, hierarchy and interaction. Its images are placeholder gradients and its names, prices and copy are drafts.

- **Open it:** open `standalone-preview.html` in a browser. It switches device, theme and type pairing, and runs the swipeable style deck, shortlist and compare. It loads fonts from Google Fonts, so it needs a connection.
- **Source:** `Main.dc.html` is the source of the design canvas.
- **Screenshots:** `desktop-light.png`, `desktop-dark.png`, `mobile-light.png`, plus section shots.
- **About page ("Our Story" in the menu; draft, Layout A chosen by the owner):** the preview bar has a Homepage/Our Story switch. The page has two layouts (Layout A, the owner's choice, and Layout B, kept as a fallback) and a founder-card switch (Cards now, + Links, + Links + story) that shows how the cards grow once social links and a written story exist. Every photograph is a labelled placeholder until the client's official photographs arrive. Screenshots: `about-layout-a-*.png` and `about-layout-b-*.png`. The live copy below has it (published 2026-12-20).
- **Live copy:** https://claude.ai/artifact/2Dsmz8zpcRMHCcmX3aQY19 (public).

## Rebuilding the logo kit

Needs Node.js and, for the PNG exports, Microsoft Edge.

```powershell
cd assets/brand/logo/source
npm install
node build-kit.mjs        # SVGs, PNGs and icons (add --no-png to skip the PNGs)
node build-preview.mjs    # preview.html
```

## Milestones

M1 foundations · M2 discovery · M3 creator side · M4 shortlist, compare and enquiry · M5 admin, trust and launch. Details and scope notes are in `BRIEF.md`.

## Placeholders and open items

Domain (`framesetu.example`), contact email, phone and WhatsApp, legal entity and social handles are placeholders until the client supplies them. Real creators and portfolio images, the OTP and email provider choices, and a lawyer review (India's DPDP Act, terms, creator image-rights declarations) are still pending. The full list is in `BRIEF.md`.

## Licence

No licence has been chosen. All rights are reserved by the owner until one is added.
