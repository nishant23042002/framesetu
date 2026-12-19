# FRAMESETU logo kit

**Maison style, Midnight Platinum palette.** Wide-tracked editorial capitals in Cormorant Garamond: a lighter FRAME beside a heavier SETU, over a hairline with a small diamond and the tagline, inside the original viewfinder corner brackets. The brackets are the one thing kept from the original logo: top-left and bottom-right, square-cut miter joins, same stroke and the same arm proportions (TL arms 17% of the frame width and 53% of its height, BR arms 13.3% and 61%), resized to wrap each lockup. Every letter is an outline, so no fonts are needed to display any file here. Open `preview.html` (or `preview.png`) to see everything together.

The original kit (ivory, obsidian and champagne-gold, light and bold sans) is kept untouched in `../logo-v1/`. The concept page that led to this choice is in `../logo-concepts/`.

## Files
| File | Use |
|---|---|
| `framesetu-logo-primary.svg` / `-dark.svg` | Brackets, wordmark, diamond rule and tagline. Hero areas, social cards, Open Graph image, documents. |
| `framesetu-logo-full.svg` / `-dark.svg` | Primary plus the descriptor "PHOTOGRAPHY • FILMS • BEAUTY • CREATIVE". Footer, presentations, about page. |
| `framesetu-logo-full-original-text.svg` / `-dark.svg` | Same as full but the descriptor without Beauty ("PHOTOGRAPHY • FILMS • CREATIVE"), as in the original file. |
| `framesetu-wordmark.svg` / `-dark.svg` | Wordmark with compact brackets. Site header. |
| `framesetu-brackets.svg` | The two brackets alone, in a mid platinum that works on light and dark. |
| `framesetu-brackets-animated.svg` | Brackets that draw themselves in (about 1.4 s). Respects `prefers-reduced-motion`. |
| `framesetu-mark.svg` / `-dark.svg` | "FS" in brackets, transparent. Avatars, small spaces. |
| `framesetu-app-icon.svg` | The mark on a midnight rounded tile. |
| `favicon.svg`, `icons/` | Favicon (heavier cut with short corner ticks, on its own midnight tile so it works in light and dark tabs), `favicon.ico` (16, 32, 48), `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`. |
| `png/` | Transparent PNG exports of the lockups, wordmark and mark (lockups 2000 px wide, wordmark 1200, mark 1024). |
| `source/` | The scripts that generate everything (see "Rebuilding"). |

The "-dark" files are for midnight or dark photo backgrounds: letters become near-white.

## Colours
| Name | Hex | Use |
|---|---|---|
| Midnight | `#0A1226` | Dark surface, app-icon tile |
| Ink | `#0A1224` | Text on light |
| Platinum | `#9FABC2` | Brackets and rule on dark (8.1:1 on midnight) |
| Steel | `#7C89A6` | Brackets and rule on light (3.2:1 on cloud) |
| Slate | `#46557A` | Descriptor and accent text on light (6.8:1) |
| Mist | `#B9C5DE` | Descriptor and accent text on dark (10.7:1) |
| Cloud | `#F5F6F8` | Light surface |
| Silver | `#E9ECF1` | Second light surface |

Platinum on cloud is only 2.1:1, which is why the light files use the deeper steel for the brackets. Brackets are decorative, so the 3:1 figure is a comfort target, not a requirement. Never use platinum or steel for small text; use slate (light) or mist (dark).

## Using it well
- Clear space: keep at least the height of the capital F free on all sides (the lockup files already include about that much).
- Header sizes: wordmark about **190 px wide on desktop and 148 px on phones**, 200 px in the footer. Below 120 px use the mark.
- Minimum widths: wordmark 120 px; primary lockup 440 px (its tagline is small capitals, about 6 px tall there; below that use the wordmark); full lockup 600 px (its descriptor is smaller still). The favicon works down to 16 px.
- The weight contrast between FRAME and SETU is deliberate but subtle: it is clearest at 300 px and wider.
- Do not recolour the brackets, stretch the lockups, or place the light lockup on busy photos (use the dark one on a scrim).
- On the site, inline the wordmark SVG and swap the class fills for theme tokens: letters `currentColor`, brackets the bracket token (steel on light, platinum on dark). `design/homepage-preview/Main.dc.html` does exactly this.

## Next.js wiring (when the site exists)
- `favicon.svg` as `app/icon.svg` (or `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`), `icons/favicon.ico` as `app/favicon.ico` for older browsers, `icons/apple-touch-icon.png` as `app/apple-icon.png`.
- In the web manifest list `icons/icon-192.png`, `icons/icon-512.png` and `icons/icon-maskable-512.png` (purpose `maskable`).

## Notes and choices to confirm
- The descriptor includes Beauty; `-original-text` keeps the original wording if Beauty stays out of the logo.
- The "FS" mark and the favicon are new derivatives (the original has no standalone symbol). The favicon uses a heavier cut and short corner ticks so the F and S stay readable at 16 px.
- Brackets are platinum (steel on light) to match the site theme; the original kit's are champagne gold. Switching is a colour change in `source/build-kit.mjs` (`PAL`, `MID`).
- Fonts used for the outlines are Cormorant Garamond and Montserrat, both SIL Open Font License 1.1.
- Checked in Microsoft Edge (rendering, PNG export) only.

## Rebuilding
From `source/`: `npm install`, then `node build-kit.mjs` (writes every SVG, PNG and icon; needs Microsoft Edge for the PNGs, or add `--no-png`) and `node build-preview.mjs` (writes `preview.html`). `preview.png` is an Edge headless screenshot of that page at 1240 px wide. `make-ico.mjs` packs the favicon PNGs into the `.ico`.
