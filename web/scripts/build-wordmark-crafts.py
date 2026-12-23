"""
Builds src/components/brand/wordmark-crafts.ts: the four film-strip frames of the animated logo
(Photography, Films, Makeup, Salon), each an icon and a label, centred exactly on the wordmark.

Why outlines: the labels are drawn as paths, not live text, so their width is known to the unit and the
strip cannot shift if a font is slow to load or missing. The labels are Montserrat Medium (the face closest
to the wordmark's own letters; SIL Open Font License), 100 units to the em so the capitals are 70 units
tall (two thirds of the wordmark's 105), tracked 14 units. English only for now: when other languages go
live, give each its own labels (or skip the strip) in Header.tsx.

Run (not part of the normal build; it needs fontTools and a Montserrat 500 .woff or .ttf):
  python build-wordmark-crafts.py --font montserrat-500.woff [--lib <folder holding fontTools>]
then format the result with prettier. The geometry constants below come from the wordmark itself
(assets/brand/logo-v1): letters span x 247 to 1364 and y 350 to 455.
"""

import argparse
import json
import sys

ap = argparse.ArgumentParser()
ap.add_argument("--font", required=True)
ap.add_argument("--lib")
ap.add_argument("--out", default="../src/components/brand/wordmark-crafts.ts")
args = ap.parse_args()
if args.lib:
    sys.path.insert(0, args.lib)

from fontTools.pens.boundsPen import BoundsPen  # noqa: E402
from fontTools.pens.svgPathPen import SVGPathPen  # noqa: E402
from fontTools.pens.transformPen import TransformPen  # noqa: E402
from fontTools.svgLib.path import parse_path  # noqa: E402
from fontTools.ttLib import TTFont  # noqa: E402

# ---- the wordmark's own measurements
LETTERS_LEFT, LETTERS_RIGHT = 247.0, 1364.0
CAP_TOP, CAP_BOTTOM = 350.0, 455.0
CX = (LETTERS_LEFT + LETTERS_RIGHT) / 2  # 805.5
CY = (CAP_TOP + CAP_BOTTOM) / 2  # 402.5

# ---- the strip
SIZE = 100.0  # font size in units: Montserrat's capitals are 0.7 em, so 70 units tall
TRACK = 14.0
ICON_SCALE = 3.5  # the 24 unit icon grid to wordmark units
ICON_STROKE = 2.0  # in grid units: 7 wordmark units, between the light and bold halves of the wordmark
GAP = 34.0  # between icon and label

ICONS = {
    "photo": {
        "label": "PHOTOGRAPHY",
        "paths": [
            "M4.5 8h2.6l1.4-2.2h7L16.9 8h2.6a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"
        ],
        "circles": [(12, 13, 3.6)],
        "rects": [],
    },
    "film": {
        "label": "FILMS",
        "paths": ["M8 5v14M16 5v14M3.5 9.5H8M3.5 14.5H8M16 9.5h4.5M16 14.5h4.5"],
        "circles": [],
        "rects": [(3.5, 5, 17, 14, 2)],
    },
    "beauty": {
        "label": "MAKEUP",
        "paths": [
            "M18.5 3.5l2 2-7.6 8.4-2.4-2.4z",
            "M10.5 11.5C8 11 6 12.6 6 14.8c0 2-1 3.2-2.5 4.2 3.8.8 8-.2 8-4",
        ],
        "circles": [],
        "rects": [],
    },
    "salon": {
        "label": "SALON",
        "paths": ["M8.4 8.2L20 18M8.4 15.8L20 6"],
        "circles": [(6.5, 6.5, 2.5), (6.5, 17.5, 2.5)],
        "rects": [],
    },
}

font = TTFont(args.font)
glyphs = font.getGlyphSet()
cmap = font.getBestCmap()
upm = font["head"].unitsPerEm
cap = getattr(font["OS/2"], "sCapHeight", 700)
s = SIZE / upm
assert abs(cap * s - 70) < 0.5, f"cap height is {cap * s}, expected 70"


def label_outline(text):
    """The label's outline as one absolute path, its ink centred on CX with its capitals centred on CY."""
    pens, pen_x = [], 0.0
    for i, ch in enumerate(text):
        name = cmap[ord(ch)]
        bp = BoundsPen(glyphs)
        glyphs[name].draw(bp)
        pens.append((name, pen_x, bp.bounds))
        pen_x += glyphs[name].width * s + (TRACK if i < len(text) - 1 else 0)
    first, last = pens[0], pens[-1]
    ink_left = first[1] + (first[2][0] * s if first[2] else 0)
    ink_right = last[1] + (last[2][2] * s if last[2] else last[1])
    return pens, ink_left, ink_right - ink_left


def icon_ink(icon):
    """Ink box of an icon in grid units, strokes included: (left, top, right, bottom)."""
    xs, ys = [], []
    for d in icon["paths"]:
        bp = BoundsPen(None)
        parse_path(d, bp)
        x0, y0, x1, y1 = bp.bounds
        xs += [x0, x1]
        ys += [y0, y1]
    for cx, cy, r in icon["circles"]:
        xs += [cx - r, cx + r]
        ys += [cy - r, cy + r]
    for x, y, w, h, _r in icon["rects"]:
        xs += [x, x + w]
        ys += [y, y + h]
    half = ICON_STROKE / 2
    return min(xs) - half, min(ys) - half, max(xs) + half, max(ys) + half


def fmt(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


out = []
report = []
for key, icon in ICONS.items():
    text = icon["label"]
    pens, ink_left, label_w = label_outline(text)
    l, t, r, b = icon_ink(icon)
    icon_w = (r - l) * ICON_SCALE
    total = icon_w + GAP + label_w
    start = CX - total / 2
    # icon: its ink box centred on (icon centre, CY)
    icon_cx = start + icon_w / 2
    tx = icon_cx - ((l + r) / 2) * ICON_SCALE
    ty = CY - ((t + b) / 2) * ICON_SCALE
    # label: ink starts at start + icon_w + GAP; capitals centred on CY
    label_left = start + icon_w + GAP
    baseline = CY + (cap * s) / 2
    svg = SVGPathPen(glyphs, ntos=lambda v: fmt(v))
    for name, px, _b in pens:
        pen = TransformPen(svg, (s, 0, 0, -s, label_left - ink_left + px, baseline))
        glyphs[name].draw(pen)
    d = svg.getCommands()
    markup = []
    for p in icon["paths"]:
        markup.append(f'<path d="{p}"/>')
    for cx, cy, rr in icon["circles"]:
        markup.append(f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="{fmt(rr)}"/>')
    for x, y, w, h, rx in icon["rects"]:
        markup.append(f'<rect x="{fmt(x)}" y="{fmt(y)}" width="{fmt(w)}" height="{fmt(h)}" rx="{fmt(rx)}"/>')
    out.append(
        "  {\n"
        f"    key: {json.dumps(key)},\n"
        f"    label: {json.dumps(text)},\n"
        "    /** The icon on its 24 unit grid, placed and scaled so its ink is centred on the strip. */\n"
        f"    iconTransform: {json.dumps(f'translate({fmt(tx)} {fmt(ty)}) scale({ICON_SCALE})')},\n"
        f"    icon: {json.dumps(''.join(markup))},\n"
        "    /** The label outline, in the wordmark's own coordinates. */\n"
        f"    outline: {json.dumps(d)},\n"
        "  }"
    )
    report.append(
        f"{text:12s} icon {icon_w:6.1f} + gap {GAP:.0f} + label {label_w:7.1f} = {total:7.1f}  "
        f"x {start:6.1f} to {start + total:7.1f}  (letters {LETTERS_LEFT:.0f} to {LETTERS_RIGHT:.0f})"
    )

header = f"""// GENERATED by scripts/build-wordmark-crafts.py. Do not edit by hand.
// The four film-strip frames of the animated logo: Montserrat Medium outlines (capitals 70 units tall, 14 tracking)
// and the craft icons (stroke {ICON_STROKE} on a 24 grid, scale {ICON_SCALE}), each group centred on the wordmark
// (x {CX}, y {CY}).
export const CRAFT_ICON_STROKE = {ICON_STROKE};
export const CRAFT_FRAMES = [
"""
open(args.out, "w", encoding="utf-8").write(header + ",\n".join(out) + ",\n] as const;\n")
print("\n".join(report))
