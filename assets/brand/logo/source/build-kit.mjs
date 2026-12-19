// FRAMESETU logo kit builder: "Maison" style (editorial serif capitals), "Midnight Platinum" palette.
// Frame = the two corner brackets from the original logo (square-cut miter joins, same arm proportions).
// All letters are converted to outlines, so no fonts are needed to display any output file.
// Usage (from this folder): npm install && node build-kit.mjs     (needs Microsoft Edge for the PNG exports)
import opentype from 'opentype.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const FONTS = path.join(import.meta.dirname, 'node_modules', '@fontsource');
const EDGE = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].find((p) => fs.existsSync(p));

// ---------------------------------------------------------------- palette (Midnight Platinum)
const PAL = {
  light: { ink: '#0A1224', deep: '#46557A', br: '#7C89A6', bg: '#F5F6F8' },
  dark: { ink: '#F1F4FA', deep: '#B9C5DE', br: '#9FABC2', bg: '#0A1226' },
};
const MID = '#8C99B4'; // mode-neutral bracket colour for the brackets-only files
const TILE = '#0A1226'; // app-icon / favicon tile

// ---------------------------------------------------------------- fonts
function load(pkg, name) {
  const b = fs.readFileSync(path.join(FONTS, pkg, 'files', `${name}.woff`));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const tryLoad = (pkg, name, fallback) => { try { return load(pkg, name); } catch { return fallback; } };
const CG = {
  300: load('cormorant-garamond', 'cormorant-garamond-latin-300-normal'),
  400: load('cormorant-garamond', 'cormorant-garamond-latin-400-normal'),
  500: load('cormorant-garamond', 'cormorant-garamond-latin-500-normal'),
  600: load('cormorant-garamond', 'cormorant-garamond-latin-600-normal'),
  i400: load('cormorant-garamond', 'cormorant-garamond-latin-400-italic'),
  i500: load('cormorant-garamond', 'cormorant-garamond-latin-500-italic'),
  i600: load('cormorant-garamond', 'cormorant-garamond-latin-600-italic'),
};
CG.i700 = tryLoad('cormorant-garamond', 'cormorant-garamond-latin-700-italic', CG.i600);
CG[700] = tryLoad('cormorant-garamond', 'cormorant-garamond-latin-700-normal', CG[600]);
const MO500 = load('montserrat', 'montserrat-latin-500-normal');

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
    l: Math.min(...p.map((o) => o.l)), r: Math.max(...p.map((o) => o.r)),
    t: Math.min(...p.map((o) => o.t)), b: Math.max(...p.map((o) => o.b)),
    svg: p.map((o) => `<path class="${o.cls}" d="${o.d}"/>`).join(''),
  };
}
function justify(font, text, size, width, cx, base, cls) {
  const probe = run(font, text, size, 0, 0, base);
  const n = [...text].length - 1;
  const track = (width - (probe.r - probe.l)) / n;
  const o = run(font, text, size, track, cx - width / 2 - probe.l, base);
  return { ...o, track, svg: `<path class="${cls}" d="${o.d}"/>` };
}
const capH = (font, size) => (font.charToGlyph('H').getBoundingBox().y2 * size) / font.unitsPerEm;

// ---------------------------------------------------------------- frame (unchanged from the original logo)
// Original: TL "M390 288H178V430", BR "M1256 555H1422V393", stroke 12. As ratios of the frame box:
// TL arms .17W/.53H, BR arms .133W/.61H.
const ARMS = {
  full: (W, H) => ({ tlH: W * 0.17, tlV: H * 0.53, brH: W * 0.133, brV: H * 0.61 }),
  head: (W, H) => ({ tlH: W * 0.14, tlV: H * 0.5, brH: W * 0.11, brV: H * 0.5 }),
  mark: (W, H) => ({ tlH: W * 0.33, tlV: H * 0.32, brH: W * 0.26, brV: H * 0.37 }),
  tick: (W, H) => ({ tlH: W * 0.2, tlV: H * 0.2, brH: W * 0.2, brV: H * 0.2 }),
};
function bracketPaths(x0, y0, x1, y1, kind) {
  const a = ARMS[kind](x1 - x0, y1 - y0), f = Math.round;
  return [
    `M${f(x0 + a.tlH)} ${f(y0)}H${f(x0)}V${f(y0 + a.tlV)}`,
    `M${f(x1 - a.brH)} ${f(y1)}H${f(x1)}V${f(y1 - a.brV)}`,
  ];
}
function frame(x0, y0, x1, y1, kind, sw) {
  const [tl, br] = bracketPaths(x0, y0, x1, y1, kind);
  return `<g class="accs" stroke-width="${sw}" stroke-linejoin="miter" stroke-miterlimit="10" fill="none"><path id="bracket-tl" d="${tl}"/><path id="bracket-br" d="${br}"/></g>`;
}
const vbOf = (x0, y0, x1, y1, m = 40) => [x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m].map(Math.round);

// ---------------------------------------------------------------- the Maison designs
const diamondRule = (cx, y, l, r, gap = 26) =>
  `<g class="accs" stroke-width="2"><path d="M${r1(l)} ${y}H${r1(cx - gap)}M${r1(cx + gap)} ${y}H${r1(r)}"/></g>` +
  `<path class="acc" d="M${cx} ${y - 8}L${cx + 8} ${y}L${cx} ${y + 8}L${cx - 8} ${y}Z"/>`;
// light FRAME + heavier SETU, wide-tracked capitals
const wordmark = (size, base, cx) => {
  const tr = size * 0.2;
  return runs([{ font: CG[400], text: 'FRAME', size, track: tr, cls: 'ink' }, { font: CG[600], text: 'SETU', size, track: tr, cls: 'ink' }], base, cx);
};

function lockup(descriptor) {
  const cx = 800, base = 455, size = 150;
  const w = wordmark(size, base, cx);
  const ruleY = base + 62;
  const tag = justify(MO500, 'EVERY MOMENT DESERVES ITS FRAME.', 25, (w.r - w.l) * 0.84, cx, ruleY + 62, 'ink');
  let body = w.svg + diamondRule(cx, ruleY, w.l, w.r) + tag.svg;
  let bottom = tag.b;
  if (descriptor) {
    const descBase = tag.b + 64;
    const desc = justify(MO500, descriptor, 16, (w.r - w.l) * 0.58, cx, descBase, 'deep');
    const ry = r1(descBase - capH(MO500, 16) / 2);
    body += `<g class="accs" stroke-width="2"><path d="M${r1(w.l)} ${ry}H${r1(desc.l - 30)}M${r1(desc.r + 30)} ${ry}H${r1(w.r)}"/></g>` + desc.svg;
    bottom = desc.b;
  }
  const x0 = w.l - 74, y0 = w.t - 64, x1 = w.r + 60, y1 = bottom + 30;
  return { vb: vbOf(x0, y0, x1, y1), body: frame(x0, y0, x1, y1, 'full', 12) + body, box: [x0, y0, x1, y1] };
}
function header() {
  const cx = 500, base = 140, size = 120;
  const w = wordmark(size, base, cx);
  const x0 = w.l - 40, y0 = w.t - 34, x1 = w.r + 34, y1 = base + 30;
  return { vb: vbOf(x0, y0, x1, y1, 8), body: frame(x0, y0, x1, y1, 'head', 9) + w.svg };
}
// FS mark. heavy = favicon cut (thicker letters and short corner ticks so it holds at 16 px)
function markBody(heavy) {
  const size = heavy ? 318 : 236, tr = heavy ? 6 : 12;
  const F = heavy ? CG[700] : CG[500], S = heavy ? CG[700] : CG[600];
  const base = 256 + capH(F, size) / 2;
  const w = runs([{ font: F, text: 'F', size, track: tr, cls: 'ink' }, { font: S, text: 'S', size, track: tr, cls: 'ink' }], base, 256);
  const box = heavy ? [52, 66, 460, 446] : [66, 112, 446, 400];
  return frame(...box, heavy ? 'tick' : 'mark', heavy ? 40 : 20) + w.svg;
}

// ---------------------------------------------------------------- svg wrappers
const style = (m, br) => `.ink{fill:${PAL[m].ink}}.deep{fill:${PAL[m].deep}}.acc{fill:${br}}.accs{stroke:${br}}`;
function svg({ vb, body }, mode, title, { w, h, bg, rx, extraStyle = '' } = {}) {
  const [x, y, vw, vh] = vb;
  const br = PAL[mode].br;
  const bgEl = bg ? `<rect x="${x}" y="${y}" width="${vw}" height="${vh}"${rx ? ` rx="${rx}"` : ''} fill="${bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${vw} ${vh}" width="${w || vw}" height="${h || vh}" role="img" aria-labelledby="t"><title id="t">${title}</title><style>${style(mode, br)}${extraStyle}</style>${bgEl}${body}</svg>\n`;
}
const write = (rel, text) => { const p = path.join(ROOT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); return p; };

// ---------------------------------------------------------------- build parts
const DESC = 'PHOTOGRAPHY \u2022 FILMS \u2022 BEAUTY \u2022 CREATIVE';
const DESC_ORIG = 'PHOTOGRAPHY \u2022 FILMS \u2022 CREATIVE';
const P = { primary: lockup(), full: lockup(DESC), fullOrig: lockup(DESC_ORIG), wordmark: header() };
const MARK = { vb: [0, 0, 512, 512], body: markBody(false) };
const FAV = { vb: [0, 0, 512, 512], body: markBody(true) };

const files = {};
for (const mode of ['light', 'dark']) {
  const sfx = mode === 'dark' ? '-dark' : '';
  files[`framesetu-logo-primary${sfx}.svg`] = svg(P.primary, mode, 'FRAMESETU: Every Moment Deserves Its Frame.');
  files[`framesetu-logo-full${sfx}.svg`] = svg(P.full, mode, 'FRAMESETU: Photography, Films, Beauty, Creative.');
  files[`framesetu-logo-full-original-text${sfx}.svg`] = svg(P.fullOrig, mode, 'FRAMESETU: Photography, Films, Creative.');
  files[`framesetu-wordmark${sfx}.svg`] = svg(P.wordmark, mode, 'FRAMESETU');
  files[`framesetu-mark${sfx}.svg`] = svg(MARK, mode, 'FRAMESETU mark: F and S inside viewfinder brackets.');
}
// brackets alone (mode-neutral colour) + animated
{
  const [x0, y0, x1, y1] = P.primary.box;
  const vb = vbOf(x0, y0, x1, y1, 20);
  const [tl, br] = bracketPaths(x0, y0, x1, y1, 'full');
  const [vx, vy, vw, vh] = vb;
  files['framesetu-brackets.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}" role="img" aria-labelledby="t"><title id="t">FRAMESETU viewfinder brackets</title><g fill="none" stroke="${MID}" stroke-width="12" stroke-linejoin="miter" stroke-miterlimit="10"><path id="bracket-tl" d="${tl}"/><path id="bracket-br" d="${br}"/></g></svg>\n`;
  files['framesetu-brackets-animated.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}" role="img" aria-labelledby="t d"><title id="t">FRAMESETU viewfinder brackets</title><desc id="d">Two platinum corner brackets that draw themselves in.</desc><style>.b{fill:none;stroke:${MID};stroke-width:12;stroke-linejoin:miter;stroke-miterlimit:10;stroke-dasharray:1;stroke-dashoffset:1;animation:draw 1.1s cubic-bezier(.65,0,.35,1) forwards}.b2{animation-delay:.3s}@keyframes draw{to{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){.b{animation:none;stroke-dashoffset:0}}</style><path class="b" pathLength="1" d="${tl}"/><path class="b b2" pathLength="1" d="${br}"/></svg>\n`;
}
// app icon, favicon, maskable, apple touch
const tile = (inner, rx) => ({ vb: [0, 0, 512, 512], body: inner, rx });
files['framesetu-app-icon.svg'] = svg(MARK, 'dark', 'FRAMESETU app icon', { bg: TILE, rx: 112 });
const favSvg = svg(FAV, 'dark', 'FRAMESETU favicon', { bg: TILE, rx: 104 });
files['favicon.svg'] = favSvg;
const maskable = svg({ vb: [0, 0, 512, 512], body: `<g transform="translate(256 256) scale(.7) translate(-256 -256)">${markBody(false)}</g>` }, 'dark', 'FRAMESETU maskable icon', { bg: TILE });
const apple = svg({ vb: [0, 0, 512, 512], body: `<g transform="translate(256 256) scale(.86) translate(-256 -256)">${markBody(false)}</g>` }, 'dark', 'FRAMESETU touch icon', { bg: TILE });
const icon192 = svg(MARK, 'dark', 'FRAMESETU icon', { bg: TILE, rx: 112 });

// clean + write svgs (keep source/, png/, icons/ folders; regenerate files)
for (const f of fs.readdirSync(ROOT)) if (f.endsWith('.svg')) fs.unlinkSync(path.join(ROOT, f));
for (const [name, text] of Object.entries(files)) write(name, text);
write('icons/favicon.svg', favSvg);

// ---------------------------------------------------------------- PNG export through Edge headless
function png(svgText, w, h, outRel, transparent = true) {
  if (!EDGE) throw new Error('Microsoft Edge not found');
  const tmp = path.join(os.tmpdir(), `fs-kit-${process.pid}-${Math.random().toString(36).slice(2)}.svg`);
  fs.writeFileSync(tmp, svgText.replace(/(<svg[^>]*?) width="[^"]*" height="[^"]*"/, `$1 width="${w}" height="${h}"`));
  const out = path.join(ROOT, outRel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const args = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`,
    ...(transparent ? ['--default-background-color=00000000'] : []), `--screenshot=${out}`, 'file:///' + tmp.replace(/\\/g, '/')];
  try { execFileSync(EDGE, args, { stdio: 'ignore', timeout: 60000 }); } catch { /* Edge prints a harmless pipe error and may exit non-zero */ }
  fs.unlinkSync(tmp);
  if (!fs.existsSync(out)) throw new Error('png not written: ' + outRel);
}
if (!process.argv.includes('--no-png')) {
  const wide = (part, W) => [W, Math.round((W * part.vb[3]) / part.vb[2])];
  for (const mode of ['light', 'dark']) {
    const sfx = mode === 'dark' ? '-dark' : '';
    let [w, h] = wide(P.primary, 2000); png(files[`framesetu-logo-primary${sfx}.svg`], w, h, `png/framesetu-logo-primary${sfx}.png`);
    [w, h] = wide(P.full, 2000); png(files[`framesetu-logo-full${sfx}.svg`], w, h, `png/framesetu-logo-full${sfx}.png`);
    [w, h] = wide(P.wordmark, 1200); png(files[`framesetu-wordmark${sfx}.svg`], w, h, `png/framesetu-wordmark${sfx}.png`);
    png(files[`framesetu-mark${sfx}.svg`], 1024, 1024, `png/framesetu-mark${sfx}.png`);
  }
  for (const s of [16, 32, 48]) png(favSvg, s, s, `icons/favicon-${s}.png`);
  png(apple, 180, 180, 'icons/apple-touch-icon.png', false);
  png(icon192, 192, 192, 'icons/icon-192.png');
  png(icon192, 512, 512, 'icons/icon-512.png');
  png(maskable, 512, 512, 'icons/icon-maskable-512.png', false);
  execFileSync(process.execPath, [path.join(import.meta.dirname, 'make-ico.mjs'), path.join(ROOT, 'icons/favicon.ico'), ...[16, 32, 48].map((s) => path.join(ROOT, `icons/favicon-${s}.png`))], { stdio: 'inherit' });
}
console.log('svg files:', Object.keys(files).length + 1, '| primary viewBox', P.primary.vb.join(' '), '| wordmark', P.wordmark.vb.join(' '), '| full', P.full.vb.join(' '));
