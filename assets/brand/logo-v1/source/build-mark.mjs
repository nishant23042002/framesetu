// FRAMESETU mark / icon builder. Reuses the F and S geometry from build-logo.mjs (_geometry.json).
// Usage: node build-mark.mjs <outDir>
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2];
const G = JSON.parse(fs.readFileSync(path.join(OUT, '_geometry.json'), 'utf8'));
const C = { ink: '#0D1113', ivory: '#FDFAF3', gold: '#D1AE7C' };
const r2 = (n) => Math.round(n * 100) / 100;
const write = (name, content) => { fs.writeFileSync(path.join(OUT, name), content); console.log('wrote', name); };

// ---------- full mark, 512 grid: light F + bold S inside two gold viewfinder brackets
const k = 1.7;
const fx = 105.5, sx = fx + 75 * 0 + (321.5 - 247) * k + 26; // S ink-left = F right + 26
const baseY = 345.3;
const F_T = `translate(${r2(fx - 247 * k)} ${r2(baseY - 455 * k)}) scale(${k})`;
const S_T = `translate(${r2(sx - 911 * k)} ${r2(baseY - 455 * k)}) scale(${k})`;
const markBody = (ink) =>
  `<g fill="none" stroke="${C.gold}" stroke-width="20" stroke-linejoin="miter" stroke-miterlimit="10">` +
  `<path id="bracket-tl" d="M192 122H66V208"/><path id="bracket-br" d="M348 390H446V292"/></g>` +
  `<g fill="${ink}"><path id="mark-f" transform="${F_T}" d="${G.LIGHT.F}"/><path id="mark-s" transform="${S_T}" d="${G.S_PATH}"/></g>`;

const wrap = (inner, vb = '0 0 512 512', title = 'FRAMESETU', desc = 'FRAMESETU mark: F and S inside viewfinder brackets.') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="512" height="512" role="img" aria-labelledby="t d"><title id="t">${title}</title><desc id="d">${desc}</desc>${inner}</svg>\n`;

write('framesetu-mark.svg', wrap(markBody(C.ink)));
write('framesetu-mark-dark.svg', wrap(markBody(C.ivory)));
write('framesetu-app-icon.svg', wrap(`<rect width="512" height="512" rx="112" fill="${C.ink}"/>` + markBody(C.ivory), '0 0 512 512', 'FRAMESETU app icon', 'FRAMESETU mark on an obsidian tile.'));
// square full-bleed tiles for apple-touch (iOS rounds it) and maskable icons (content inside the safe zone)
write('_tile-square.svg', wrap(`<rect width="512" height="512" fill="${C.ink}"/>` + markBody(C.ivory)));
write('_tile-maskable.svg', wrap(`<rect width="512" height="512" fill="${C.ink}"/><g transform="translate(56.32 56.32) scale(0.78)">${markBody(C.ivory)}</g>`));

// ---------- favicon, 64 grid: heavier F so it survives at 16px, bold S
const cap = 24, ks = 24.5 / 108;
const FAV_F = 'M0 0H17V4.7H5.3V9.2H15V13.9H5.3V24H0Z';
const fLeft = 11.5, sLeft = fLeft + 17 + 3.6, top = 20;
const favicon =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-labelledby="t"><title id="t">FRAMESETU</title>` +
  `<rect width="64" height="64" rx="14" fill="${C.ink}"/>` +
  `<g fill="none" stroke="${C.gold}" stroke-width="3.4" stroke-linejoin="miter" stroke-miterlimit="10"><path d="M22 14.7H7.7V25"/><path d="M42 49.3H56.3V39"/></g>` +
  `<g fill="${C.ivory}"><path transform="translate(${fLeft} ${top})" d="${FAV_F}"/>` +
  `<path transform="translate(${r2(sLeft - 911 * ks)} ${r2(top + cap - 455 * ks)}) scale(${r2(ks * 10000) / 10000})" d="${G.S_PATH}"/></g></svg>\n`;
write('favicon.svg', favicon);
write('_favicon-square.svg', favicon.replace('rx="14" ', ''));
