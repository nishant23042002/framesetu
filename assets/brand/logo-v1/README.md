# FRAMESETU logo kit

Rebuilt as clean SVG from `assets/brand/logo-original.jpg` (1600x900). Every letter is an outline: no fonts are needed to display any file here. Open `preview.html` (or `preview.png`) to see everything together.

## Files
| File | Use |
|---|---|
| `framesetu-logo-primary.svg` / `-dark.svg` | Brackets, wordmark and tagline. Hero areas, social cards, documents. |
| `framesetu-logo-full.svg` / `-dark.svg` | Primary plus the descriptor "PHOTOGRAPHY • FILMS • BEAUTY • CREATIVE". Footer, presentations, about page. |
| `framesetu-logo-full-original-text.svg` | Same as full but with the descriptor exactly as in the original file (no Beauty). Use if Films stays and Beauty is not added to the logo. |
| `framesetu-wordmark.svg` / `-dark.svg` | Wordmark with compact brackets. Site header. |
| `framesetu-brackets.svg` | The two gold brackets alone. |
| `framesetu-brackets-animated.svg` | Brackets that draw themselves in (about 1.4s). Respects `prefers-reduced-motion`. |
| `framesetu-mark.svg` / `-dark.svg` | F and S in brackets, transparent. Small spaces, avatars. |
| `framesetu-app-icon.svg` | The mark on an obsidian rounded tile. |
| `favicon.svg`, `icons/` | Favicon (heavier F for small sizes), `favicon.ico` (16, 32, 48), `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`. |
| `png/` | Transparent PNG exports of the lockups and the mark. |
| `source/` | The scripts that generate every file (see "Rebuilding"). |

The "-dark" files are for obsidian or dark photo backgrounds: letters become ivory, the gold stays.

## Colors
- Ivory `#FDFAF3`, obsidian ink `#0D1113`, champagne gold `#D1AE7C` (measured from the original).
- Ink on ivory is 18.2:1. Gold on ivory is only 2.0:1, so on light backgrounds gold is decorative (brackets, hairlines). For gold text on ivory use `#8A6A3B` (4.8:1). Gold on obsidian is 9.1:1.

## Using it well
- Clear space: keep at least the cap height of the wordmark free on all sides (in the lockup files that is about the padding already built in).
- Minimum widths: primary or full lockup 240px; wordmark 120px; below that use the mark. The mark works down to 16px through `favicon.svg`.
- Do not recolor the gold, stretch the lockups, or place the light lockup on busy photos (use the dark one on a scrim).
- Animation on the site: inline the SVG and target `#bracket-tl` and `#bracket-br` (stroked paths, `stroke-width` 12), or use `framesetu-brackets-animated.svg` as is. Each letter has an id (`l-f`, `l-r`, `l-a`, `l-m`, `l-e`, `b-s`, `b-e`, `b-t`, `b-u`).

## Next.js wiring (when the site exists)
- Put `icons/favicon.ico` at `app/favicon.ico`, `favicon.svg` at `app/icon.svg`, and `icons/apple-touch-icon.png` at `app/apple-icon.png`.
- In the web manifest list `icons/icon-192.png`, `icons/icon-512.png` and `icons/icon-maskable-512.png` (purpose `maskable`).

## How faithful the rebuild is
- Positions, stroke widths, brackets and hairlines were measured from the JPG and checked by overlaying the rebuild on the original: edges agree within about 1 to 2px at 1600px width.
- Hand-built outlines: F, R, A (crossbar-less), M, E (light) and E, T, U (bold). The bold S and the small tagline and descriptor text use Montserrat (SIL Open Font License 1.1) outlines, fitted word by word to the original's spacing. Letter shapes in the small text differ very slightly from the original's own.
- Choices to confirm: the descriptor now includes Beauty; the header brackets are shorter than the original's so they fit a wordmark-only lockup; the FS mark and the favicon are new derivatives (the original has no standalone symbol).

## Rebuilding
From `source/`: `npm install opentype.js @fontsource/montserrat`, then
`node build-logo.mjs . ../out` and `node build-mark.mjs ../out` (the second needs the first's `_geometry.json`). `make-ico.mjs` packs PNGs into an `.ico`. PNGs were rendered with Edge headless at the sizes shown in `png/` and `icons/`.
