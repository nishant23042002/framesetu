// FRAMESETU logo builder. Geometry is measured from assets/brand/logo-original.jpg (1600x900 px space).
// Usage: node build-logo.mjs <toolsDir> <outDir>
import opentype from 'opentype.js';
import fs from 'node:fs';
import path from 'node:path';

const TOOLS = process.argv[2];
const OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });

const C = { ink: '#0D1113', ivory: '#FDFAF3', gold: '#D1AE7C' };

function loadFont(w) {
  const buf = fs.readFileSync(`${TOOLS}/node_modules/@fontsource/montserrat/files/montserrat-latin-${w}-normal.woff`);
  return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}
const F400 = loadFont(Number(process.env.SMALL_WEIGHT || 400));
const F700 = loadFont(Number(process.env.BOLD_WEIGHT || 700));
const r2 = (n) => Math.round(n * 100) / 100;

// ---- text layout with tracking; returns path data and ink extents
function layout(font, text, size, x0, baseline, tracking) {
  const s = size / font.unitsPerEm;
  let x = x0, d = '', inkL = null, inkR = null;
  for (const ch of text) {
    const g = font.charToGlyph(ch);
    if (ch !== ' ') {
      const bb = g.getBoundingBox();
      d += g.getPath(x, baseline, size).toPathData(2);
      if (inkL === null) inkL = x + bb.x1 * s;
      inkR = x + bb.x2 * s;
    }
    x += g.advanceWidth * s + tracking;
  }
  return { d, inkL, inkR, end: x };
}
// choose tracking and origin so the ink spans [left, right] exactly
function fit(font, text, size, left, right) {
  const probe = layout(font, text, size, 0, 0, 0);
  const n = [...text].length - 1; // advances between first and last glyph
  const t = (right - left - (probe.inkR - probe.inkL)) / n;
  const x0 = left - probe.inkL;
  return { t, x0 };
}

// ---- fixed geometry (original pixel space)
const YT = 350, YB = 455;
const LIGHT = {
  F: 'M247 350H321.5V358.55H256.35V396.3H314.5V404.85H256.35V455H247Z',
  R:
    'M374 350H426.9A29 29 0 0 1 426.9 408.05H383.35V455H374Z' +
    'M383.35 358.55V399.5H426.9A19.65 20.5 0 0 0 426.9 358.55Z' +
    'M411.86 399H422.26L460.9 455H450.5Z',
  A: 'M489.6 455L547.6 349.2L603.2 455H593.2L547.4 367.6L499.6 455Z',
  M: 'M646 455V350L699.5 408.57L753 350V455H743.6V371.9L699.5 422.29L655.4 371.9V455Z',
  E: 'M808 350H877V358.55H817.35V396.3H869.5V404.85H817.35V446.45H877V455H808Z',
};
const BOLD = {
  E: 'M1038 350H1118V370.4H1061.2V390.9H1112V411.2H1061.2V434.4H1118.5V455H1038Z',
  T: 'M1150 350H1242V370.4H1207.3V455H1184.3V370.4H1150Z',
  U:
    'M1274 350.4H1297.2V411C1297.2 424.6 1305.5 433 1319 433C1332.5 433 1340.8 424.6 1340.8 411V350.4H1364V411' +
    'C1364 438.9 1346.9 456 1319 456C1291.1 456 1274 438.9 1274 411Z',
};
const SG = F700.charToGlyph('S'), SB = SG.getBoundingBox();
const S_SCALE = 108 / (SB.y2 - SB.y1); // fit the bold S to the measured 108px tall S (x 911..., y 348..456)
const S_PATH = SG.getPath(911 - SB.x1 * S_SCALE, 456 + SB.y1 * S_SCALE, F700.unitsPerEm * S_SCALE).toPathData(2);

// brackets as stroked centre-lines (stroke 12)
const BR_TL = 'M390 288H178V430';
const BR_BR = 'M1256 555H1422V393';

// ---- tagline and descriptor: each word is fitted to the ink extents measured in the original
const TAG_SIZE = 32.9, TAG_BASE = 528;
const TAG_WORDS = [['EVERY', 259, 417], ['MOMENT', 457, 677], ['DESERVES', 718, 987], ['ITS', 1027, 1098], ['FRAME', 1138, 1307]];
let tagD = '';
TAG_WORDS.forEach(([w, l, r]) => {
  const f = fit(F400, w, TAG_SIZE, l, r);
  tagD += layout(F400, w === 'FRAME' ? 'FRAME.' : w, TAG_SIZE, f.x0, TAG_BASE, f.t).d;
});
const TAG = { d: tagD };

const DESC_SIZE = 22.86, DESC_BASE = 616;
const DESC_WORDS = { PHOTOGRAPHY: [447, 729], FILMS: [792, 900], CREATIVE: [962, 1152] };
const DESC_FITS = {};
for (const [w, [l, r]] of Object.entries(DESC_WORDS)) DESC_FITS[w] = fit(F400, w, DESC_SIZE, l, r);
const DESC_T = Object.values(DESC_FITS).reduce((a, f) => a + f.t, 0) / 3; // mean tracking, used for new words
const BULLET_D = 6.6, BULLET_Y = 608, GAP_BEFORE = 28, GAP_AFTER = 29;
function descriptor(words, centerX, exact) {
  const parts = []; let cursor = 0;
  words.forEach((w, i) => {
    const t = DESC_FITS[w] ? DESC_FITS[w].t : DESC_T;
    const m = layout(F400, w, DESC_SIZE, 0, DESC_BASE, t);
    parts.push({ w, t, x0: cursor - m.inkL, width: m.inkR - m.inkL });
    cursor += m.inkR - m.inkL;
    if (i < words.length - 1) { parts.push({ bullet: true, cx: cursor + GAP_BEFORE + BULLET_D / 2 }); cursor += GAP_BEFORE + BULLET_D + GAP_AFTER; }
  });
  const total = cursor, shift = centerX - total / 2;
  let d = '', bullets = '';
  parts.forEach((p) => {
    if (p.bullet) bullets += `<circle cx="${r2(p.cx + shift)}" cy="${BULLET_Y}" r="${BULLET_D / 2}"/>`;
    else d += layout(F400, p.w, DESC_SIZE, p.x0 + shift, DESC_BASE, p.t).d;
  });
  return { d, bullets, left: shift, right: shift + total };
}
// exact copy of the original layout (for the overlay test only)
function descriptorExact() {
  let d = '';
  for (const [w, [l]] of Object.entries(DESC_WORDS)) { const f = DESC_FITS[w]; d += layout(F400, w, DESC_SIZE, f.x0, DESC_BASE, f.t).d; }
  const bullets = [759, 931].map((cx) => `<circle cx="${cx}" cy="${BULLET_Y}" r="${BULLET_D / 2}"/>`).join('');
  return { d, bullets, left: 447, right: 1152 };
}
const DESC_ORIG = descriptorExact();
const DESC_NEW = descriptor(['PHOTOGRAPHY', 'FILMS', 'BEAUTY', 'CREATIVE'], 799.5);

// ---- svg parts
const wordmarkPaths = (fill) =>
  `<g id="wordmark" fill="${fill}">` +
  `<path id="l-f" d="${LIGHT.F}"/><path id="l-r" d="${LIGHT.R}"/><path id="l-a" d="${LIGHT.A}"/><path id="l-m" d="${LIGHT.M}"/><path id="l-e" d="${LIGHT.E}"/>` +
  `<path id="b-s" d="${S_PATH}"/><path id="b-e" d="${BOLD.E}"/><path id="b-t" d="${BOLD.T}"/><path id="b-u" d="${BOLD.U}"/>` +
  `</g>`;
const bracketsFull = (stroke = C.gold) =>
  `<g id="brackets" fill="none" stroke="${stroke}" stroke-width="12" stroke-linejoin="miter" stroke-miterlimit="10">` +
  `<path id="bracket-tl" d="${BR_TL}"/><path id="bracket-br" d="${BR_BR}"/></g>`;
const taglinePaths = (fill) => `<g id="tagline" fill="${fill}"><path d="${TAG.d}"/></g>`;
const descriptorPaths = (fill, desc) =>
  `<g id="descriptor" fill="${fill}"><path d="${desc.d}"/>${desc.bullets}</g>` +
  `<g id="descriptor-lines" fill="${C.gold}"><rect x="260" y="606" width="${r2(desc.left - 28 - 260)}" height="2"/><rect x="${r2(desc.right + 29)}" y="606" width="${r2(1339 - desc.right - 29)}" height="2"/></g>`;

function svg({ viewBox, body, title, desc, bg }) {
  const [x, y, w, h] = viewBox;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d">` +
    `<title id="t">${title}</title><desc id="d">${desc}</desc>` +
    (bg ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}"/>` : '') +
    body +
    `</svg>\n`
  );
}
function write(name, content) { fs.writeFileSync(path.join(OUT, name), content); console.log('wrote', name, content.length, 'bytes'); }

// compare sheet (original canvas, original descriptor) for overlay testing
write('_compare.svg', svg({ viewBox: [0, 0, 1600, 900], bg: C.ivory, title: 'compare', desc: 'overlay test',
  body: bracketsFull() + wordmarkPaths(C.ink) + taglinePaths(C.ink) + descriptorPaths(C.ink, DESC_ORIG) }));

// compact bracket pair for the header wordmark lockup
const COMPACT_TL = 'M372 300H178V396'; // corner (172,294), arms 200 x 102 (centre-lines)
const COMPACT_BR = 'M1268 505H1422V405'; // corner (1428,511), arms 160 x 100
const compactBrackets = (stroke) =>
  `<g id="brackets" fill="none" stroke="${stroke}" stroke-width="12" stroke-linejoin="miter" stroke-miterlimit="10"><path id="bracket-tl" d="${COMPACT_TL}"/><path id="bracket-br" d="${COMPACT_BR}"/></g>`;

const variants = [
  { suffix: '', ink: C.ink, gold: C.gold },
  { suffix: '-dark', ink: C.ivory, gold: C.gold },
];
for (const v of variants) {
  write(`framesetu-logo-primary${v.suffix}.svg`, svg({
    viewBox: [112, 222, 1376, 399],
    title: 'FRAMESETU', desc: 'FRAMESETU logo: wordmark with viewfinder brackets and the tagline Every Moment Deserves Its Frame.',
    body: bracketsFull(v.gold) + wordmarkPaths(v.ink) + taglinePaths(v.ink),
  }));
  write(`framesetu-logo-full${v.suffix}.svg`, svg({
    viewBox: [112, 222, 1376, 455],
    title: 'FRAMESETU', desc: 'FRAMESETU logo: wordmark, viewfinder brackets, tagline and the descriptor Photography, Films, Beauty, Creative.',
    body: bracketsFull(v.gold) + wordmarkPaths(v.ink) + taglinePaths(v.ink) + descriptorPaths(v.ink, DESC_NEW),
  }));
  write(`framesetu-wordmark${v.suffix}.svg`, svg({
    viewBox: [152, 274, 1296, 257],
    title: 'FRAMESETU', desc: 'FRAMESETU wordmark with viewfinder brackets.',
    body: compactBrackets(v.gold) + wordmarkPaths(v.ink),
  }));
}

// same lockup with the descriptor exactly as in the original file (Photography, Films, Creative)
write('framesetu-logo-full-original-text.svg', svg({
  viewBox: [112, 222, 1376, 455],
  title: 'FRAMESETU', desc: 'FRAMESETU logo: wordmark, viewfinder brackets, tagline and the original descriptor Photography, Films, Creative.',
  body: bracketsFull(C.gold) + wordmarkPaths(C.ink) + taglinePaths(C.ink) + descriptorPaths(C.ink, DESC_ORIG),
}));

// standalone brackets: static + animated draw-in
write('framesetu-brackets.svg', svg({
  viewBox: [160, 270, 1280, 304], title: 'FRAMESETU viewfinder brackets', desc: 'Two gold corner brackets.',
  body: bracketsFull(C.gold),
}));
write('framesetu-brackets-animated.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="160 270 1280 304" width="1280" height="304" role="img" aria-labelledby="t d">` +
  `<title id="t">FRAMESETU viewfinder brackets</title><desc id="d">Two gold corner brackets that draw themselves in.</desc>` +
  `<style>.b{fill:none;stroke:${C.gold};stroke-width:12;stroke-linejoin:miter;stroke-miterlimit:10;stroke-dasharray:1;stroke-dashoffset:1;animation:draw 1.1s cubic-bezier(.65,0,.35,1) forwards}.b2{animation-delay:.3s}@keyframes draw{to{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){.b{animation:none;stroke-dashoffset:0}}</style>` +
  `<path class="b" pathLength="1" d="${BR_TL}"/><path class="b b2" pathLength="1" d="${BR_BR}"/></svg>\n`);

// export geometry for the mark builder
fs.writeFileSync(path.join(OUT, '_geometry.json'), JSON.stringify({ LIGHT, BOLD, S_PATH, S_SCALE, descT: DESC_T, newDesc: { l: DESC_NEW.left, r: DESC_NEW.right } }, null, 1));
console.log('descriptor word tracking', Object.entries(DESC_FITS).map(([w,f])=>w+':'+f.t.toFixed(2)).join(' '), 'new span', DESC_NEW.left.toFixed(1), DESC_NEW.right.toFixed(1));
