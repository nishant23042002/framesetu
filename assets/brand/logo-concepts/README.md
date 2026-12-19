# FRAMESETU logo and theme concepts

Four new logo styles and five new colour themes. **Historical page, written before the choice:** the owner picked **Maison** (style 01) with **Midnight Platinum**, and that is now the kit in `../logo/`. The original kit is kept in `../logo-v1/`. The page below still calls the original logo "current".

Open `index.html` (one self-contained file: fonts and the current logo are embedded). Use the pills at the top to switch theme and light/dark; the last section shows each style in a header and hero.

## What stays the same
The frame: two gold corner brackets (top-left and bottom-right), square-cut miter joins, same stroke and the same arm proportions as the current logo (TL arms 17% of the frame width and 53% of its height, BR arms 13.3% and 61%). They are resized to wrap each wordmark, nothing else.

## Logo styles (`svg/`)
| Style | Idea |
|---|---|
| 01 Maison | Wide-tracked Cormorant capitals, light FRAME + heavier SETU, diamond rule. Same serif as the site headings. |
| 02 Signature | Upright light "Frame" + italic deep-gold "Setu". Echoes the italic gold word in the headlines. |
| 03 Aperture Arch | Double-arch emblem (the "setu" bridge) with a gold dot, over a single-weight Jost wordmark. |
| 04 Monogram Label | Interlocked ink F and gold S (knock-out overlap) above a spaced Montserrat wordmark. |

Each style has `-lockup` (full, with tagline), `-header` (wordmark only, for the nav) and `-mark` (compact icon), each in `-light` and `-dark`. All letters are outlines. The files use the **current** colours so the frame stays the same gold; rebuild with another theme (below) once one is chosen.

## Themes
Emerald Noir, Bordeaux Rosé, Midnight Platinum, Espresso Bronze, Royal Plum (plus the current Ivory & Champagne for comparison). Each has light and dark tokens in the site's shape (bg, bg2, fg, muted, accent, accent text). Text and accent text are at least 4.5:1 on their background in every theme and mode; the bracket accent is decorative only. The numbers are shown on the page.

## Rebuilding
From `source/`: `npm install`, then `node build-concepts.mjs [theme]` where theme is `current`, `emerald`, `bordeaux`, `platinum`, `espresso` or `plum`. It rewrites `svg/` and `index.html`.

## Not done yet (after you choose)
Full kit for the chosen style (primary, full with descriptor, dark, animated brackets, PNG exports), favicon and app icons (16 px needs a heavier cut for the serif marks, as in the current kit), wiring the theme into the homepage preview tokens.
