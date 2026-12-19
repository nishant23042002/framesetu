// FRAMESETU logo + theme concepts builder.
// The corner-bracket frame (top-left + bottom-right, square-cut, same stroke and arm proportions as the
// current logo) is kept; everything inside it is new. All letters are converted to outlines (no fonts needed).
// Usage: node build-concepts.mjs [themeKey]   (themeKey sets the colours of the standalone SVG files; default "current")
import opentype from 'opentype.js';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const FONTS = path.join(import.meta.dirname, 'node_modules', '@fontsource');
const FILE_THEME = process.argv[2] || 'current';

// ---------------------------------------------------------------- fonts
function load(pkg, name) {
  const b = fs.readFileSync(path.join(FONTS, pkg, 'files', `${name}.woff`));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const CG = {
  300: load('cormorant-garamond', 'cormorant-garamond-latin-300-normal'),
  400: load('cormorant-garamond', 'cormorant-garamond-latin-400-normal'),
  500: load('cormorant-garamond', 'cormorant-garamond-latin-500-normal'),
  600: load('cormorant-garamond', 'cormorant-garamond-latin-600-normal'),
  i400: load('cormorant-garamond', 'cormorant-garamond-latin-400-italic'),
  i500: load('cormorant-garamond', 'cormorant-garamond-latin-500-italic'),
  i600: load('cormorant-garamond', 'cormorant-garamond-latin-600-italic'),
};
const JO = {
  300: load('jost', 'jost-latin-300-normal'),
  400: load('jost', 'jost-latin-400-normal'),
  500: load('jost', 'jost-latin-500-normal'),
};
const MO = {
  400: load('montserrat', 'montserrat-latin-400-normal'),
  500: load('montserrat', 'montserrat-latin-500-normal'),
};

// ---------------------------------------------------------------- themes (same token shape as the site: bg, bg2, fg, muted, accent, accentText)
const THEMES = {
  current: {
    name: 'Ivory & Champagne', badge: 'Current', mood: 'The palette you have now: warm ivory, obsidian, sand-gold.',
    best: 'Baseline for comparison.',
    accent: '#D1AE7C',
    light: { bg: '#FDFAF3', bg2: '#F6F0E3', fg: '#0D1113', muted: '#585C60', accentText: '#8A6A3B', card: '#FFFFFF' },
    dark: { bg: '#0D1113', bg2: '#141A1D', fg: '#FDFAF3', muted: '#AEB4B7', accentText: '#D1AE7C', card: '#12171A' },
  },
  emerald: {
    name: 'Emerald Noir', badge: 'Top pick', mood: 'Deep forest-emerald with antique gold. Old-money, calm, very photographic: skin tones and gold both pop on green-black.',
    best: 'Strongest all-round premium feel; keeps the gold brackets you already have.',
    accent: '#C9A55C',
    light: { bg: '#F6F2E9', bg2: '#ECE6D8', fg: '#0B1F1A', muted: '#4A5A53', accentText: '#7C5E22', card: '#FFFFFF' },
    dark: { bg: '#07201B', bg2: '#0C2A24', fg: '#F4EFE3', muted: '#A9B8B0', accentText: '#D5B36B', card: '#0A2520' },
  },
  bordeaux: {
    name: 'Bordeaux Rosé', badge: 'Beauty-led', mood: 'Oxblood and blush with rose-gold. Feels like a couture salon; warm and feminine without being pink.',
    best: 'Best if bridal, makeup and salon creators are most of your audience.',
    accent: '#C8917D',
    light: { bg: '#FBF4F0', bg2: '#F3E6E0', fg: '#2A0E16', muted: '#66505A', accentText: '#8A4E3E', card: '#FFFFFF' },
    dark: { bg: '#25090F', bg2: '#330F18', fg: '#FBF1EC', muted: '#CDAFB0', accentText: '#E0A892', card: '#2D0D15' },
  },
  platinum: {
    name: 'Midnight Platinum', badge: 'Modern', mood: 'Ink-navy with cool platinum. Crisp, contemporary, gallery-like; the only cool option here.',
    best: 'Best if you want films and photography to lead and a tech-premium tone.',
    accent: '#9FABC2',
    light: { bg: '#F5F6F8', bg2: '#E9ECF1', fg: '#0A1224', muted: '#4D5870', accentText: '#46557A', card: '#FFFFFF' },
    dark: { bg: '#0A1226', bg2: '#101A34', fg: '#F1F4FA', muted: '#A5AFC4', accentText: '#B9C5DE', card: '#0E1730' },
  },
  espresso: {
    name: 'Espresso Bronze', badge: 'Quiet luxury', mood: 'Oat, espresso and bronze. Earthy, understated, editorial; the most "magazine" of the set.',
    best: 'Best for a soft, timeless, wedding-album feel.',
    accent: '#A47E55',
    light: { bg: '#F1EADF', bg2: '#E6DCCD', fg: '#241B15', muted: '#5A4E43', accentText: '#74522E', card: '#F9F4EB' },
    dark: { bg: '#1A1411', bg2: '#241C17', fg: '#F3EBDF', muted: '#B9ADA0', accentText: '#CFA67B', card: '#201813' },
  },
  plum: {
    name: 'Royal Plum', badge: 'Statement', mood: 'Aubergine with marigold-gold. Rich and celebratory, a nod to Indian wedding colour without looking loud.',
    best: 'Best if you want to stand apart from every black-and-gold photography site.',
    accent: '#D6A24A',
    light: { bg: '#FAF5F0', bg2: '#F0E6E4', fg: '#2A1230', muted: '#62506A', accentText: '#855A0E', card: '#FFFFFF' },
    dark: { bg: '#1E0C26', bg2: '#2A1234', fg: '#F8EFF3', muted: '#C4B0C8', accentText: '#E2B45F', card: '#26102F' },
  },
};
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const t of Object.values(THEMES)) {
  for (const m of ['light', 'dark']) {
    const p = t[m];
    p.c = { fg: contrast(p.fg, p.bg), muted: contrast(p.muted, p.bg), accentText: contrast(p.accentText, p.bg), accent: contrast(t.accent, p.bg) };
  }
}

// ---------------------------------------------------------------- text → outlines
const r1 = (n) => Math.round(n * 10) / 10;
function run(font, text, size, track, x0, base) {
  const s = size / font.unitsPerEm;
  let x = x0, d = '', l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
  for (const ch of text) {
    const g = font.charToGlyph(ch);
    if (ch !== ' ') {
      const bb = g.getBoundingBox();
      d += g.getPath(x, base, size).toPathData(2);
      l = Math.min(l, x + bb.x1 * s); r = Math.max(r, x + bb.x2 * s);
      t = Math.min(t, base - bb.y2 * s); b = Math.max(b, base - bb.y1 * s);
    }
    x += g.advanceWidth * s + track;
  }
  return { d, l, r, t, b, end: x - track };
}
// several runs on one baseline, centred on cx. runs: [{font,text,size,track,cls}]
function runs(list, base, cx) {
  const place = (x0) => {
    let x = x0; const out = [];
    for (const R of list) { const o = run(R.font, R.text, R.size, R.track, x, base); out.push({ ...o, cls: R.cls }); x = o.end + R.track + (R.gap || 0); }
    return out;
  };
  const p0 = place(0);
  const l = Math.min(...p0.map((o) => o.l)), r = Math.max(...p0.map((o) => o.r));
  const p = place(cx - (l + r) / 2);
  return {
    items: p, l: Math.min(...p.map((o) => o.l)), r: Math.max(...p.map((o) => o.r)),
    t: Math.min(...p.map((o) => o.t)), b: Math.max(...p.map((o) => o.b)),
    svg: p.map((o) => `<path class="${o.cls}" d="${o.d}"/>`).join(''),
  };
}
// one run, tracking chosen so the ink is exactly `width` wide, centred on cx
function justify(font, text, size, width, cx, base, cls) {
  const probe = run(font, text, size, 0, 0, base);
  const n = [...text].length - 1;
  const track = (width - (probe.r - probe.l)) / n;
  const o = run(font, text, size, track, cx - width / 2 - probe.l, base);
  return { ...o, track, ratio: track / size, svg: `<path class="${cls}" d="${o.d}"/>` };
}
const capH = (font, size) => { const g = font.charToGlyph('H'); return (g.getBoundingBox().y2 * size) / font.unitsPerEm; };

// ---------------------------------------------------------------- frame (kept from the current logo)
// Current logo: TL bracket "M390 288H178V430", BR bracket "M1256 555H1422V393", stroke 12, miter joins.
// As ratios of the frame box: TL arms .17W/.53H, BR arms .133W/.61H.
const ARMS = {
  full: (W, H) => ({ tlH: W * 0.17, tlV: H * 0.53, brH: W * 0.133, brV: H * 0.61 }),
  head: (W, H) => ({ tlH: W * 0.14, tlV: H * 0.5, brH: W * 0.11, brV: H * 0.5 }),
  mark: (W, H) => ({ tlH: W * 0.33, tlV: H * 0.32, brH: W * 0.26, brV: H * 0.37 }),
};
function frame(x0, y0, x1, y1, kind, sw) {
  const a = ARMS[kind](x1 - x0, y1 - y0);
  const f = (n) => Math.round(n);
  return `<g class="accs" stroke-width="${sw}" stroke-linejoin="miter" stroke-miterlimit="10" fill="none">` +
    `<path id="bracket-tl" d="M${f(x0 + a.tlH)} ${f(y0)}H${f(x0)}V${f(y0 + a.tlV)}"/>` +
    `<path id="bracket-br" d="M${f(x1 - a.brH)} ${f(y1)}H${f(x1)}V${f(y1 - a.brV)}"/></g>`;
}
const vbOf = (x0, y0, x1, y1, m = 40) => [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m].map(Math.round);

// ---------------------------------------------------------------- shared pieces
const diamondRule = (cx, y, l, r, gap = 26) =>
  `<g class="accs" stroke-width="2"><path d="M${r1(l)} ${y}H${r1(cx - gap)}M${r1(cx + gap)} ${y}H${r1(r)}"/></g>` +
  `<path class="acc" d="M${cx} ${y - 8}L${cx + 8} ${y}L${cx} ${y + 8}L${cx - 8} ${y}Z"/>`;

function archEmblem(cx, yb, a, h, sw, dot = true, deck = true) {
  const arch = (aa, w) => `<path class="accs" stroke-width="${w}" fill="none" d="M${cx - aa} ${yb}V${yb - h}A${aa} ${aa} 0 0 1 ${cx + aa} ${yb - h}V${yb}"/>`;
  return arch(a, sw) + arch(a - sw * 3.4, sw * 0.62) +
    (dot ? `<circle class="acc" cx="${cx}" cy="${yb - sw * 4.2}" r="${sw * 1.5}"/>` : '') +
    (deck ? `<path class="accs" stroke-width="${sw * 0.62}" d="M${cx - a - sw * 4}  ${yb}H${cx + a + sw * 4}"/>` : '');
}

// ---------------------------------------------------------------- the four styles
// each returns { vb, body, meta }
const S = {};

// 1 — MAISON: classic editorial capitals
S.maison = {
  id: 'maison', n: '01', name: 'Maison', kicker: 'Editorial serif capitals',
  blurb: 'Wide-tracked Cormorant capitals, a light FRAME against a heavier SETU, with a gold diamond rule. It is the same serif as your headings, so logo and page read as one voice.',
  feel: 'Fashion house · timeless · confident',
  lockup() {
    const cx = 800, base = 455, size = 150, tr = size * 0.2;
    const w = runs([{ font: CG[400], text: 'FRAME', size, track: tr, cls: 'ink' }, { font: CG[600], text: 'SETU', size, track: tr, cls: 'ink' }], base, cx);
    const ruleY = base + 62;
    const tag = justify(MO[500], 'EVERY MOMENT DESERVES ITS FRAME.', 25, (w.r - w.l) * 0.84, cx, ruleY + 62, 'ink');
    const x0 = w.l - 74, y0 = w.t - 64, x1 = w.r + 60, y1 = tag.b + 30;
    const body = frame(x0, y0, x1, y1, 'full', 12) + w.svg + diamondRule(cx, ruleY, w.l, w.r) + tag.svg;
    return { vb: vbOf(x0, y0, x1, y1), body, ratio: tag.ratio };
  },
  header() {
    const cx = 500, base = 140, size = 120, tr = size * 0.2;
    const w = runs([{ font: CG[400], text: 'FRAME', size, track: tr, cls: 'ink' }, { font: CG[600], text: 'SETU', size, track: tr, cls: 'ink' }], base, cx);
    const x0 = w.l - 40, y0 = w.t - 34, x1 = w.r + 34, y1 = base + 30;
    return { vb: vbOf(x0, y0, x1, y1, 8), body: frame(x0, y0, x1, y1, 'head', 9) + w.svg };
  },
  mark() {
    const size = 236, tr = 12;
    const base = 256 + capH(CG[500], size) / 2;
    const w = runs([{ font: CG[500], text: 'F', size, track: tr, cls: 'ink' }, { font: CG[600], text: 'S', size, track: tr, cls: 'ink' }], base, 256);
    return { vb: [0, 0, 512, 512], body: frame(66, 112, 446, 400, 'mark', 20) + w.svg };
  },
};

// 2 — SIGNATURE: upright + italic two-voice wordmark
S.signature = {
  id: 'signature', n: '02', name: 'Signature', kicker: 'Mixed-case serif with an italic accent',
  blurb: 'A light upright "Frame" meeting an italic "Setu" in deep gold, the same trick as the italic gold word in your headlines ("the artist", "its frame"). Warmer and more personal, like a studio signature.',
  feel: 'Boutique · romantic · human',
  lockup() {
    const cx = 800, base = 470, size = 238;
    const w = runs([{ font: CG[300], text: 'Frame', size, track: -1, cls: 'ink' }, { font: CG.i500, text: 'Setu', size, track: -1, cls: 'deep', gap: 4 }], base, cx);
    const tagBase = base + 92;
    const tag = run(CG.i400, 'Every moment deserves its frame.', 44, 1.5, 0, tagBase);
    const dx = cx - (tag.l + tag.r) / 2;
    const tag2 = run(CG.i400, 'Every moment deserves its frame.', 44, 1.5, dx, tagBase);
    const x0 = w.l - 84, y0 = w.t - 70, x1 = w.r + 66, y1 = tag2.b + 34;
    const body = frame(x0, y0, x1, y1, 'full', 12) + w.svg + `<path class="ink" d="${tag2.d}"/>`;
    return { vb: vbOf(x0, y0, x1, y1), body };
  },
  header() {
    const cx = 500, base = 150, size = 150;
    const w = runs([{ font: CG[300], text: 'Frame', size, track: -1, cls: 'ink' }, { font: CG.i500, text: 'Setu', size, track: -1, cls: 'deep', gap: 3 }], base, cx);
    const x0 = w.l - 44, y0 = w.t - 34, x1 = w.r + 36, y1 = base + 32;
    return { vb: vbOf(x0, y0, x1, y1, 8), body: frame(x0, y0, x1, y1, 'head', 9) + w.svg };
  },
  mark() {
    const size = 300;
    const base = 256 + capH(CG[300], size) / 2;
    const w = runs([{ font: CG[300], text: 'F', size, track: 0, cls: 'ink' }, { font: CG.i500, text: 's', size, track: 0, cls: 'deep', gap: 6 }], base, 256);
    return { vb: [0, 0, 512, 512], body: frame(66, 112, 446, 400, 'mark', 20) + w.svg };
  },
};

// 3 — APERTURE ARCH: bridge-arch emblem + airy geometric sans
S.aperture = {
  id: 'aperture', n: '03', name: 'Aperture Arch', kicker: 'Emblem + airy geometric sans',
  blurb: 'A double arch for the "setu" (bridge) with a single gold dot, the lens or the moment, resting inside it. Set over a quiet single-weight Jost wordmark. The emblem stands alone as favicon and app icon.',
  feel: 'Modern · architectural · app-ready',
  lockup() {
    const cx = 800;
    const emTop = 226, a = 66, h = 62, yb = emTop + a + h;
    const base = yb + 74 + capH(JO[400], 104);
    const w = runs([{ font: JO[400], text: 'FRAMESETU', size: 104, track: 104 * 0.5, cls: 'ink' }], base, cx);
    const tagBase = base + 74;
    const tag = justify(MO[500], 'EVERY MOMENT DESERVES ITS FRAME.', 21, (w.r - w.l) * 0.56, cx, tagBase, 'ink');
    const ruleY = tagBase - capH(MO[500], 21) / 2;
    const x0 = w.l - 72, y0 = emTop - 52, x1 = w.r + 58, y1 = tagBase + 56;
    const body = frame(x0, y0, x1, y1, 'full', 12) + archEmblem(cx, yb, a, h, 8.5) + w.svg +
      `<g class="accs" stroke-width="2"><path d="M${r1(w.l)} ${r1(ruleY)}H${r1(tag.l - 34)}M${r1(tag.r + 34)} ${r1(ruleY)}H${r1(w.r)}"/></g>` + tag.svg;
    return { vb: vbOf(x0, y0, x1, y1), body };
  },
  header() {
    // emblem to the left of the wordmark, on one line
    const base = 140, size = 96;
    const w = runs([{ font: JO[400], text: 'FRAMESETU', size, track: size * 0.3, cls: 'ink' }], base, 560);
    const ch = capH(JO[400], size);
    const a = 34, h = 36, yb = base;            // emblem same height as caps + a little
    const ex = w.l - 74;
    const em = archEmblem(ex, yb, a, h, 5.5, true, false);
    const x0 = ex - a - 44, y0 = yb - h - a - 26, x1 = w.r + 34, y1 = base + 30;
    return { vb: vbOf(x0, y0, x1, y1, 8), body: frame(x0, y0, x1, y1, 'head', 9) + em + w.svg };
  },
  mark() {
    return { vb: [0, 0, 512, 512], body: frame(76, 84, 436, 428, 'mark', 20) + archEmblem(256, 340, 66, 80, 11) };
  },
};

// 4 — MONOGRAM: interlocked FS label
S.monogram = {
  id: 'monogram', n: '04', name: 'Monogram Label', kicker: 'Interlocked FS + spaced wordmark',
  blurb: 'An interlocked F and S, ink and gold, set like a luxury-label stamp above a spaced wordmark. It makes the strongest favicon, avatar and watermark of the four, and works stamped on creator badges.',
  feel: 'Luxury label · collectible · compact',
  monoParts(cx, base, size) {
    const F = run(CG[500], 'F', size, 0, 0, base);
    const Sg = run(CG.i600, 'S', size, 0, 0, base);
    const overlap = size * 0.2;
    // place F then S overlapping F's right arms; centre the pair on cx
    const fw = F.r - F.l, sw = Sg.r - Sg.l, total = fw + sw - overlap;
    const fx = cx - total / 2 - F.l;
    const sx = cx - total / 2 + fw - overlap - Sg.l;
    const f = run(CG[500], 'F', size, 0, fx, base);
    const s = run(CG.i600, 'S', size, 0, sx, base);
    return { f, s, l: f.l, r: s.r, t: Math.min(f.t, s.t), b: Math.max(f.b, s.b) };
  },
  mono(cx, base, size, uid, knock) {
    const m = this.monoParts(cx, base, size);
    const mask = `<mask id="ko-${uid}" maskUnits="userSpaceOnUse" x="-3000" y="-3000" width="9000" height="9000"><rect x="-3000" y="-3000" width="9000" height="9000" fill="#fff"/><path d="${m.s.d}" fill="#000" stroke="#000" stroke-width="${knock}" stroke-linejoin="round"/></mask>`;
    return { m, svg: `<defs>${mask}</defs><path class="ink" mask="url(#ko-${uid})" d="${m.f.d}"/><path class="deep" d="${m.s.d}"/>` };
  },
  lockup(uid = 'l') {
    const cx = 800, size = 300, base = 400;
    const { m, svg } = this.mono(cx, base, size, uid, 15);
    const wm = runs([{ font: MO[500], text: 'FRAMESETU', size: 38, track: 38 * 0.62, cls: 'ink' }], base + 82, cx);
    const ruleY = wm.b + 40;
    const tag = justify(MO[400], 'EVERY MOMENT DESERVES ITS FRAME.', 15, (wm.r - wm.l) * 0.84, cx, ruleY + 40, 'ink');
    const x0 = Math.min(m.l, wm.l) - 78, y0 = m.t - 50, x1 = Math.max(m.r, wm.r) + 60, y1 = tag.b + 30;
    const body = frame(x0, y0, x1, y1, 'full', 8) + svg + wm.svg + diamondRule(cx, ruleY, wm.l, wm.r, 22) + tag.svg;
    return { vb: vbOf(x0, y0, x1, y1), body };
  },
  header(uid = 'h') {
    // monogram + wordmark side by side
    const base = 140, size = 150;
    const { m, svg } = this.mono(0, base, size, uid, 9);
    const w = runs([{ font: MO[500], text: 'FRAMESETU', size: 46, track: 46 * 0.36, cls: 'ink' }], base - 12, 0);
    const gapX = 34;
    const shiftW = m.r + gapX - w.l;
    const wm = runs([{ font: MO[500], text: 'FRAMESETU', size: 46, track: 46 * 0.5, cls: 'ink' }], base - 12, 0);
    // re-place wordmark with explicit left edge
    const p = run(MO[500], 'FRAMESETU', 46, 46 * 0.36, 0, base - 12);
    const wmx = m.r + gapX - p.l;
    const pw = run(MO[500], 'FRAMESETU', 46, 46 * 0.36, wmx, base - 12);
    const x0 = m.l - 40, y0 = m.t - 30, x1 = pw.r + 34, y1 = base + 30;
    return { vb: vbOf(x0, y0, x1, y1, 8), body: frame(x0, y0, x1, y1, 'head', 9) + svg + `<path class="ink" d="${pw.d}"/>` };
  },
  mark(uid = 'm') {
    const size = 270, base = 256 + capH(CG[500], size) / 2;
    const { svg } = this.mono(256, base, size, uid, 17);
    return { vb: [0, 0, 512, 512], body: frame(66, 112, 446, 400, 'mark', 20) + svg };
  },
};

const ORDER = ['maison', 'signature', 'aperture', 'monogram'];

// ---------------------------------------------------------------- output helpers
function standalone(part, themeKey, mode, title) {
  const T = THEMES[themeKey], P = T[mode];
  const css = `.ink{fill:${P.fg}}.deep{fill:${P.accentText}}.acc{fill:${T.accent}}.accs{stroke:${T.accent}}`;
  const [x, y, w, h] = part.vb;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}"><title>${title}</title><style>${css}</style>${part.body}</svg>\n`;
}
function inline(part, cls = '') {
  const [x, y, w, h] = part.vb;
  return `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="FRAMESETU">${part.body}</svg>`;
}

// ---------------------------------------------------------------- write svg files (themed with FILE_THEME)
const OUT = path.join(ROOT, 'svg');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const built = {};
for (const k of ORDER) {
  const st = S[k];
  const uid = (v) => `${k}-${v}`;
  built[k] = {
    lockup: st.id === 'monogram' ? st.lockup(uid('lockup')) : st.lockup(),
    header: st.id === 'monogram' ? st.header(uid('header')) : st.header(),
    mark: st.id === 'monogram' ? st.mark(uid('mark')) : st.mark(),
  };
  for (const mode of ['light', 'dark']) {
    for (const v of ['lockup', 'header', 'mark']) {
      // unique mask ids are only needed inline; files are single-logo so ids may repeat safely
      fs.writeFileSync(path.join(OUT, `${k}-${v}-${mode}.svg`), standalone(built[k][v], FILE_THEME, mode, `FRAMESETU ${st.name} ${v}`));
    }
  }
}

// ---------------------------------------------------------------- preview page
const css = (obj) => Object.entries(obj).map(([k, v]) => `${k}:${v}`).join(';');
const themeCss = Object.entries(THEMES).map(([key, T]) => ['light', 'dark'].map((m) => {
  const P = T[m];
  const line = m === 'light' ? hexA(P.fg, 0.16) : hexA(P.fg, 0.2);
  return `body[data-theme="${key}"][data-mode="${m}"]{${css({ '--bg': P.bg, '--bg2': P.bg2, '--fg': P.fg, '--muted': P.muted, '--accent': T.accent, '--accent-text': P.accentText, '--card': P.card, '--line': line, '--btn-bg': P.fg, '--btn-fg': P.bg, '--d-bg': T.dark.bg, '--d-fg': T.dark.fg, '--d-accent': T.accent, '--d-accent-text': T.dark.accentText })}}`;
}).join('\n')).join('\n');
function hexA(hex, a) { const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return `rgba(${n[0]},${n[1]},${n[2]},${a})`; }

const b64 = (file) => fs.readFileSync(file).toString('base64');
const fontUri = (pkg, name) => 'data:font/woff;base64,' + b64(path.join(FONTS, pkg, 'files', name + '.woff'));
const svgUri = (file) => { try { return 'data:image/svg+xml;base64,' + b64(file); } catch { return ''; } };
const CUR_L = svgUri(path.join(ROOT, '..', 'logo', 'framesetu-logo-primary.svg'));
const CUR_D = svgUri(path.join(ROOT, '..', 'logo', 'framesetu-logo-primary-dark.svg'));
const fmt = (n) => n.toFixed(1);
const lockups = ORDER.map((k) => {
  const st = S[k];
  const L = st.id === 'monogram' ? st.lockup(`${k}-pg-l`) : st.lockup();
  const H = st.id === 'monogram' ? st.header(`${k}-pg-h`) : st.header();
  const H2 = st.id === 'monogram' ? st.header(`${k}-pg-h2`) : st.header();
  const M = [16, 32, 64].map((px, i) => (st.id === 'monogram' ? st.mark(`${k}-pg-m${i}`) : st.mark()));
  const Mt = st.id === 'monogram' ? st.mark(`${k}-pg-mt`) : st.mark();
  return { k, st, L, H, H2, M, Mt };
});

const swatch = (c) => `<i style="background:${c}"></i>`;
const themeCards = Object.entries(THEMES).map(([key, T]) => {
  const row = (m) => {
    const P = T[m];
    return `<div class="sw-row" style="background:${P.bg};color:${P.fg}">
      <span class="sw-lab" style="color:${P.muted}">${m === 'light' ? 'Light' : 'Dark'}</span>
      <span class="sw-chips">${swatch(P.bg)}${swatch(P.bg2)}${swatch(P.fg)}${swatch(T.accent)}${swatch(P.accentText)}</span>
      <span class="sw-num" style="color:${P.muted}">Text ${fmt(P.c.fg)} · Accent text ${fmt(P.c.accentText)} · Brackets ${fmt(P.c.accent)}</span></div>`;
  };
  return `<article class="tcard" data-pick="${key}">
    <div class="thead"><h3>${T.name}</h3><span class="badge">${T.badge}</span></div>
    <p>${T.mood}</p>${row('light')}${row('dark')}
    <p class="best"><b>Best for:</b> ${T.best}</p>
    <button class="use" data-theme-btn="${key}">Preview on this page</button></article>`;
}).join('');

const styleCards = lockups.map(({ k, st, L, H, M, Mt }) => `
<article class="scard" id="s-${k}">
  <header><span class="num">${st.n}</span><div><h3>${st.name}</h3><p class="kick">${st.kicker}</p></div></header>
  <div class="stage lg">${inline(L, 'big')}</div>
  <p class="blurb">${st.blurb}</p>
  <p class="feel"><b>Feels:</b> ${st.feel}</p>
  <div class="mini">
    <div class="navmock lg"><span class="navlogo">${inline(H, 'hdr')}</span><span class="navbtn"></span></div>
    <div class="marks lg">
      <span class="mk m16">${inline(Mt)}</span><span class="mk m32">${inline(Mt)}</span><span class="mk m64">${inline(Mt)}</span>
      <span class="tile">${inline(Mt)}</span>
    </div>
  </div>
</article>`).join('');

const heroLogos = lockups.map(({ k, H2 }) => `<span class="hl" data-s="${k}">${inline(H2, 'hdr')}</span>`).join('');
const styleTabs = lockups.map(({ k, st }) => `<button data-style-btn="${k}">${st.n} ${st.name}</button>`).join('');
const themePills = Object.entries(THEMES).map(([key, T]) => `<button class="pill" data-theme-btn="${key}"><i style="background:${T.accent}"></i>${T.name}</button>`).join('');

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FRAMESETU — logo and theme concepts</title>
<style>
@font-face{font-family:"Cormorant Garamond";font-weight:400;src:url(${fontUri("cormorant-garamond","cormorant-garamond-latin-400-normal")}) format("woff")}
@font-face{font-family:"Cormorant Garamond";font-weight:500;font-style:italic;src:url(${fontUri("cormorant-garamond","cormorant-garamond-latin-500-italic")}) format("woff")}
@font-face{font-family:"Cormorant Garamond";font-weight:600;src:url(${fontUri("cormorant-garamond","cormorant-garamond-latin-600-normal")}) format("woff")}
@font-face{font-family:Montserrat;font-weight:400;src:url(${fontUri("montserrat","montserrat-latin-400-normal")}) format("woff")}
@font-face{font-family:Montserrat;font-weight:500;src:url(${fontUri("montserrat","montserrat-latin-500-normal")}) format("woff")}
${themeCss}
*{box-sizing:border-box}
html{scroll-behavior:smooth}body{overflow-x:hidden}
body{margin:0;background:var(--bg2);color:var(--fg);font:400 15px/1.55 Montserrat,system-ui,sans-serif;transition:background .35s,color .35s}
h1,h2,h3{font-family:"Cormorant Garamond",serif;font-weight:500;margin:0;letter-spacing:-.005em}
p{margin:0}
.lg .ink{fill:var(--fg)}.lg .deep{fill:var(--accent-text)}.lg .acc{fill:var(--accent)}.lg .accs{stroke:var(--accent)}
.wrap{max-width:1240px;margin:0 auto;padding:0 28px}
.bar{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.bar .wrap{display:flex;align-items:center;gap:20px;min-height:64px;flex-wrap:wrap;padding-top:10px;padding-bottom:10px}
.bar .t{font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:500;color:var(--accent-text);margin-right:auto}
.pills{display:flex;gap:8px;flex-wrap:wrap}
.pill,.seg button,.tabs button,.use{font:500 13px/1 Montserrat,sans-serif;cursor:pointer;border:1px solid var(--line);background:transparent;color:var(--fg);border-radius:999px;min-height:40px;padding:0 16px;display:inline-flex;align-items:center;gap:8px;transition:background .2s,border-color .2s}
.pill i{width:12px;height:12px;border-radius:50%;display:inline-block}
.pill[aria-pressed=true],.seg button[aria-pressed=true],.tabs button[aria-pressed=true]{background:var(--btn-bg);color:var(--btn-fg);border-color:var(--btn-bg)}
.seg{display:flex;gap:6px}
.pill:focus-visible,.seg button:focus-visible,.tabs button:focus-visible,.use:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
section{padding:72px 0 0}
.eyebrow{font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:500;color:var(--accent-text);margin-bottom:14px}
.intro{padding-top:64px}
.intro h1{font-size:clamp(40px,5.4vw,68px);line-height:1.04}
.intro h1 em{color:var(--accent-text)}
.intro p.lead{margin-top:22px;max-width:62ch;color:var(--muted);font-size:16px}
.cur{margin-top:36px;display:flex;align-items:center;gap:28px;background:var(--bg);border:1px solid var(--line);border-radius:20px;padding:20px 28px;max-width:760px}
.cur img{height:74px;width:auto;display:block}
.cur .cd{display:none}
body[data-mode=dark] .cur .cl{display:none}body[data-mode=dark] .cur .cd{display:block}
.cur p{color:var(--muted);font-size:13px;max-width:34ch}.cur b{color:var(--fg);display:block;font-weight:500;font-size:12px;letter-spacing:.16em;text-transform:uppercase;margin-bottom:4px}
h2{font-size:clamp(30px,3.6vw,46px);line-height:1.08}
.sub{margin-top:10px;color:var(--muted);max-width:64ch}
.sgrid{margin-top:34px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}.sgrid>*,.tgrid>*{min-width:0}
.scard{background:var(--bg);border:1px solid var(--line);border-radius:26px;padding:26px 26px 24px;display:flex;flex-direction:column;gap:16px}
.scard header{display:flex;gap:16px;align-items:center}
.num{font-family:"Cormorant Garamond",serif;font-size:40px;line-height:1;color:var(--accent-text)}
.scard h3{font-size:30px;line-height:1.1}.kick{color:var(--muted);font-size:12.5px;letter-spacing:.06em}
.stage{display:flex;align-items:center;justify-content:center;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:26px;min-height:300px}
.stage .big{width:100%;max-width:560px;height:auto;display:block}
.blurb{color:var(--muted);font-size:14px}.feel{font-size:13px}
.mini{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:14px;margin-top:2px}
.navmock{display:flex;align-items:center;gap:14px;border:1px solid var(--line);border-radius:14px;background:var(--bg);padding:10px 14px;min-height:62px}
.navlogo{display:block;flex:1 1 auto;min-width:0;max-width:160px}.navlogo svg{width:100%;height:auto;display:block}
.navlinks{display:flex;gap:8px;margin-left:auto}.navlinks i{width:22px;height:5px;border-radius:3px;background:var(--line)}
.navbtn{display:block;flex:none;margin-left:auto;width:44px;height:22px;border-radius:999px;background:var(--btn-bg)}
.marks{display:flex;align-items:center;gap:12px;min-width:0;border:1px solid var(--line);border-radius:14px;padding:10px 14px;background:var(--bg)}
.mk{display:block;flex:none}.mk svg{width:100%;height:100%;display:block}
.m16{width:24px;height:24px}.m32{width:40px;height:40px}.m64{width:0;height:0;display:none!important}
.tile{width:56px;height:56px;border-radius:15px;background:var(--d-bg);border:1px solid var(--line);margin-left:auto;display:block;padding:5px;flex:none}
.tile svg{width:100%;height:100%;display:block}
.tile .ink{fill:var(--d-fg)}.tile .deep{fill:var(--d-accent-text)}
.tgrid{margin-top:34px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.tcard{background:var(--bg);border:1px solid var(--line);border-radius:22px;padding:22px;display:flex;flex-direction:column;gap:12px}
.tcard.on{border-color:var(--accent-text);box-shadow:0 0 0 1px var(--accent-text)}
.thead{display:flex;align-items:center;justify-content:space-between;gap:10px}.thead h3{font-size:26px}
.badge{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:500;border:1px solid var(--line);border-radius:999px;padding:5px 10px;color:var(--accent-text);white-space:nowrap}
.tcard>p{color:var(--muted);font-size:13.5px}
.sw-row{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;grid-template-columns:44px 1fr;gap:4px 10px;align-items:center}
.sw-lab{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:500}
.sw-chips{display:flex;gap:6px}.sw-chips i{width:26px;height:26px;border-radius:8px;border:1px solid rgba(128,128,128,.35);display:block}
.sw-num{grid-column:2;font-size:11.5px}
.best{font-size:13px!important;color:var(--fg)!important}
.use{align-self:flex-start;margin-top:auto}
.site{margin-top:30px;border:1px solid var(--line);border-radius:26px;overflow:hidden;background:var(--bg)}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-top:22px}
.snav{display:flex;align-items:center;gap:26px;padding:18px 34px;border-bottom:1px solid var(--line)}
.hl{display:none;width:190px}.hl svg{width:100%;height:auto;display:block}
body[data-style=maison] .hl[data-s=maison],body[data-style=signature] .hl[data-s=signature],body[data-style=aperture] .hl[data-s=aperture],body[data-style=monogram] .hl[data-s=monogram]{display:block}
.snav .links{display:flex;gap:26px;margin-left:auto;font-size:13px;color:var(--muted)}
.snav .btn{background:var(--btn-bg);color:var(--btn-fg);border-radius:999px;padding:11px 20px;font-size:13px;font-weight:500}
.shero{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;padding:56px 34px 60px;align-items:center}
.shero .eyebrow{margin-bottom:16px}
.shero h2{font-size:clamp(38px,5vw,64px);line-height:1.02}
.shero h2 em{color:var(--accent-text)}
.shero p{margin-top:18px;color:var(--muted);max-width:44ch}.shero p.eyebrow{max-width:none;margin-top:0}
.sbar{margin-top:26px;display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:999px;padding:7px 7px 7px 20px;max-width:440px;background:var(--card);color:var(--muted);font-size:13.5px}
.sbar b{margin-left:auto;background:var(--btn-bg);color:var(--btn-fg);border-radius:999px;padding:10px 18px;font-weight:500}
.art{aspect-ratio:4/5;max-height:440px;margin-left:auto;width:min(100%,360px);border-radius:26px;position:relative;overflow:hidden;background:radial-gradient(120% 70% at 50% 28%,var(--accent) 0,color-mix(in srgb,var(--accent-text) 55%,var(--fg)) 52%,var(--fg) 100%);box-shadow:0 30px 60px -30px rgba(0,0,0,.45)}
.art::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(0,0,0,.55))}
.art span{position:absolute;left:22px;bottom:22px;z-index:1;color:#fff;font-family:"Cormorant Garamond",serif;font-size:34px;line-height:1}
.art small{display:block;font:500 11px/1 Montserrat,sans-serif;letter-spacing:.18em;text-transform:uppercase;opacity:.85;margin-bottom:8px}
.how{margin:70px 0;padding:28px 30px;border:1px solid var(--line);border-radius:22px;background:var(--bg)}
.how h3{font-size:26px;margin-bottom:8px}.how p{color:var(--muted);max-width:80ch;font-size:14px}
@media (max-width:980px){.sgrid{grid-template-columns:minmax(0,1fr)}.tgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.shero{grid-template-columns:1fr}.art{margin:0}}
@media (max-width:640px){.bar{position:static}.pills{flex-wrap:nowrap;overflow-x:auto;width:100%;padding-bottom:4px;scrollbar-width:thin}.pill{flex:none}.stage{padding:16px;min-height:0}.scard{padding:18px}.wrap{padding:0 16px}.tgrid{grid-template-columns:1fr}.mini{grid-template-columns:1fr}.snav .links{display:none}.snav{padding:16px 18px}.shero{padding:32px 18px 36px}.cur{flex-direction:column;align-items:flex-start}.bar .t{width:100%}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
</style></head>
<body data-theme="emerald" data-mode="light" data-style="signature">
<div class="bar"><div class="wrap">
  <span class="t">FRAMESETU · logo &amp; theme concepts</span>
  <div class="pills" role="group" aria-label="Colour theme">${themePills}</div>
  <div class="seg" role="group" aria-label="Mode"><button data-mode-btn="light">Light</button><button data-mode-btn="dark">Dark</button></div>
</div></div>

<div class="wrap">
<section class="intro">
  <p class="eyebrow">Concepts · nothing here is applied to the site yet</p>
  <h1>Same frame.<br><em>A new voice</em> inside it.</h1>
  <p class="lead">Your gold corner brackets (top-left and bottom-right, square-cut) are unchanged in every concept: same corners, same joins, same arm proportions. Only what sits inside the frame is new. Use the colour pills above to restyle every logo and the mock homepage at once.</p>
  <div class="cur"><img class="cl" src="${CUR_L}" alt="Current FRAMESETU logo"><img class="cd" src="${CUR_D}" alt="Current FRAMESETU logo, dark"><p><b>Current logo</b>Light and bold geometric sans. Shown for comparison.</p></div>
</section>

<section id="logos">
  <p class="eyebrow">Four logo styles</p>
  <h2>Pick the personality.</h2>
  <p class="sub">Each style shows its full lockup, the compact header version at nav size, and the mark at small-icon sizes (24 and 40 px) and as an app icon. Final favicons get a slightly heavier cut for 16 px, as the current kit does.</p>
  <div class="sgrid">${styleCards}</div>
</section>

<section id="themes">
  <p class="eyebrow">Colour themes</p>
  <h2>Five premium palettes, plus your current one.</h2>
  <p class="sub">Every theme has a light and a dark mode in the same token shape the site already uses. Numbers are WCAG contrast ratios against that mode's background; body text needs 4.5 or more. Brackets are decorative, so they are not held to that.</p>
  <div class="tgrid">${themeCards}</div>
</section>

<section id="site">
  <p class="eyebrow">On the site</p>
  <h2>See it in a header and hero.</h2>
  <p class="sub">Choose a logo style, then change the theme or mode in the bar at the top. Photography here is a placeholder gradient.</p>
  <div class="tabs" role="group" aria-label="Logo style">${styleTabs}</div>
  <div class="site lg">
    <div class="snav">${heroLogos}<span class="links"><span>Inspiration</span><span>Categories</span><span>Locations</span><span>Trust</span></span><span class="btn">Join as a Creator</span></div>
    <div class="shero">
      <div><p class="eyebrow">Photography · Films · Beauty · Creative</p>
        <h2>Find the <em>artist</em> behind the look.</h2>
        <p>Browse real work by photographers, film-makers, makeup artists and salons across Raigad. Choose the style you love, then meet the creator behind it.</p>
        <div class="sbar">“Bridal makeup in Alibag”<b>Search</b></div></div>
      <div class="art"><span><small>Photography</small>Candid</span></div>
    </div>
  </div>
</section>

<div class="how"><h3>How to choose</h3><p>If you want the safest premium look that matches your headings, take <b>Maison</b> or <b>Signature</b> with <b>Emerald Noir</b>. If the app icon and favicon matter most, take <b>Aperture Arch</b> or <b>Monogram Label</b>. Tell me the style and theme you like and I will rebuild the full logo kit (primary, full, dark, header wordmark, animated brackets, favicon and app icons) and update the homepage preview to match.</p></div>
</div>

<script>
(function(){
  var b=document.body,q=new URLSearchParams(location.search);
  var T=${JSON.stringify(Object.keys(THEMES))},S=${JSON.stringify(ORDER)};
  function sync(){
    document.querySelectorAll('[data-theme-btn]').forEach(function(e){e.setAttribute('aria-pressed',e.dataset.themeBtn===b.dataset.theme)});
    document.querySelectorAll('[data-mode-btn]').forEach(function(e){e.setAttribute('aria-pressed',e.dataset.modeBtn===b.dataset.mode)});
    document.querySelectorAll('[data-style-btn]').forEach(function(e){e.setAttribute('aria-pressed',e.dataset.styleBtn===b.dataset.style)});
    document.querySelectorAll('.tcard').forEach(function(e){e.classList.toggle('on',e.dataset.pick===b.dataset.theme)});
    var u=new URL(location.href);u.searchParams.set('theme',b.dataset.theme);u.searchParams.set('mode',b.dataset.mode);u.searchParams.set('style',b.dataset.style);history.replaceState(null,'',u);
  }
  if(T.indexOf(q.get('theme'))>-1)b.dataset.theme=q.get('theme');
  if(q.get('mode')==='dark'||q.get('mode')==='light')b.dataset.mode=q.get('mode');
  if(S.indexOf(q.get('style'))>-1)b.dataset.style=q.get('style');
  document.addEventListener('click',function(e){
    var t=e.target.closest('[data-theme-btn],[data-mode-btn],[data-style-btn]');if(!t)return;
    if(t.dataset.themeBtn)b.dataset.theme=t.dataset.themeBtn;
    if(t.dataset.modeBtn)b.dataset.mode=t.dataset.modeBtn;
    if(t.dataset.styleBtn)b.dataset.style=t.dataset.styleBtn;
    sync();
  });
  sync();
})();
</script>
</body></html>`;
fs.writeFileSync(path.join(ROOT, 'index.html'), html);

// ---------------------------------------------------------------- report
console.log('themes (contrast: text / muted / accentText / brackets)');
for (const [k, T] of Object.entries(THEMES)) for (const m of ['light', 'dark']) {
  const c = T[m].c; console.log(k.padEnd(9), m.padEnd(5), [c.fg, c.muted, c.accentText, c.accent].map((v) => v.toFixed(1)).join(' / '));
}
console.log('maison tagline tracking ratio', lockups[0].L.ratio?.toFixed(2));
console.log('files:', fs.readdirSync(OUT).length);
