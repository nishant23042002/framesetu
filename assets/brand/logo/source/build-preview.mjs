// Builds ../preview.html (the kit sheet). Run after build-kit.mjs. Then screenshot with Edge: see README "Rebuilding".
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..');

const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return ((x + 0.05) / (y + 0.05)).toFixed(1); };
const SW = [
  ['Midnight', '#0A1226', 'dark surface, app-icon tile', '#F1F4FA'],
  ['Ink', '#0A1224', 'text on light', '#F1F4FA'],
  ['Platinum', '#9FABC2', 'brackets on dark', '#0A1226'],
  ['Steel', '#7C89A6', 'brackets on light', '#FFFFFF'],
  ['Slate', '#46557A', 'accent text on light', '#FFFFFF'],
  ['Mist', '#B9C5DE', 'accent text on dark', '#0A1226'],
  ['Cloud', '#F5F6F8', 'light surface', '#0A1224'],
  ['Silver', '#E9ECF1', 'light surface 2', '#0A1224'],
];
const sw = SW.map(([n, h, u, fg]) => `<div class="sw" style="background:${h};color:${fg}"><b>${n}</b><span>${h}</span><small>${u}</small></div>`).join('');
const facts = [
  `Ink on Cloud ${cr('#0A1224', '#F5F6F8')}:1`, `Slate on Cloud ${cr('#46557A', '#F5F6F8')}:1`, `Steel on Cloud ${cr('#7C89A6', '#F5F6F8')}:1 (decorative)`,
  `Cloud on Midnight ${cr('#F1F4FA', '#0A1226')}:1`, `Mist on Midnight ${cr('#B9C5DE', '#0A1226')}:1`, `Platinum on Midnight ${cr('#9FABC2', '#0A1226')}:1`,
].join(' · ');

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FRAMESETU logo kit</title>
<link rel="icon" href="favicon.svg">
<style>
*{box-sizing:border-box}body{margin:0;background:#F5F6F8;color:#0A1224;font:14px/1.5 "Segoe UI",system-ui,sans-serif}
.wrap{max-width:1180px;margin:0 auto;padding:44px 28px 80px}
h1{font-size:26px;margin:0 0 4px;font-weight:600}h1+p{margin:0;color:#4D5870}
h2{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#46557A;margin:56px 0 18px;font-weight:600}
.row{display:grid;gap:20px}.c2{grid-template-columns:1fr 1fr}.c3{grid-template-columns:.8fr .8fr 1.7fr}
.card{border-radius:18px;padding:28px;display:flex;flex-direction:column;gap:14px;align-items:flex-start}
.light{background:#F5F6F8;border:1px solid #D9DEE7}.white{background:#fff;border:1px solid #D9DEE7}.dark{background:#0A1226;color:#F1F4FA}
.card img{display:block;max-width:100%;height:auto}.cap{font-size:12.5px;color:#4D5870}.dark .cap{color:#A5AFC4}
.tile{display:inline-flex;gap:16px;align-items:flex-end;flex-wrap:wrap}
.zoom{image-rendering:pixelated}
.tab{display:flex;align-items:center;gap:10px;border-radius:10px 10px 0 0;padding:9px 14px;font-size:12.5px;width:230px}
.tab.l{background:#fff;border:1px solid #D9DEE7;border-bottom:0;color:#0A1224}.tab.d{background:#1B2540;color:#F1F4FA}
.sws{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.sw{border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:2px;min-height:110px;border:1px solid rgba(128,140,170,.3)}.sw span{font-size:13px}.sw small{opacity:.85;margin-top:auto}
.note{color:#4D5870;font-size:13px;margin-top:14px}
@media (max-width:820px){.c2,.c3{grid-template-columns:1fr}.sws{grid-template-columns:repeat(2,1fr)}}
</style></head><body><div class="wrap">
<h1>FRAMESETU logo kit</h1><p>Maison style (editorial serif capitals), Midnight Platinum palette. The corner-bracket frame is unchanged from the original logo. Every letter is an outline, so no fonts are needed.</p>

<h2>Light lockups</h2>
<div class="row c2">
 <div class="card light"><img src="framesetu-logo-primary.svg" alt="Primary lockup" width="520"><span class="cap">Primary: brackets, wordmark, tagline</span></div>
 <div class="card light"><img src="framesetu-logo-full.svg" alt="Full lockup" width="520"><span class="cap">Full: adds the descriptor, now with Beauty</span></div>
</div>

<h2>Dark lockups</h2>
<div class="row c2">
 <div class="card dark"><img src="framesetu-logo-primary-dark.svg" alt="Primary lockup, dark" width="520"><span class="cap">Primary, dark</span></div>
 <div class="card dark"><img src="framesetu-logo-full-dark.svg" alt="Full lockup, dark" width="520"><span class="cap">Full, dark</span></div>
</div>

<h2>Header wordmark and brackets</h2>
<div class="row c2">
 <div class="card light"><div class="tile"><img src="framesetu-wordmark.svg" alt="Wordmark" width="300"><img src="framesetu-wordmark.svg" alt="Wordmark, site header size" width="190"><img src="framesetu-wordmark.svg" alt="Wordmark, phone header size" width="148"></div><span class="cap">Wordmark at 300, 190 (site header) and 148 px (phone header)</span></div>
 <div class="card dark"><div class="tile"><img src="framesetu-wordmark-dark.svg" alt="Wordmark, dark" width="300"><img src="framesetu-wordmark-dark.svg" alt="" width="190"><img src="framesetu-wordmark-dark.svg" alt="" width="148"></div><span class="cap">Wordmark, dark</span></div>
 <div class="card white"><div class="tile"><img src="framesetu-brackets.svg" alt="Brackets" width="300"><img src="framesetu-brackets-animated.svg" alt="Brackets, animated" width="300"></div><span class="cap">Brackets, static (left), and brackets that draw themselves in (right; about 1.4 s, off under reduced motion). The animated one plays in a browser, so it is blank in the PNG snapshot.</span></div>
 <div class="card light"><img src="framesetu-logo-full-original-text.svg" alt="Full lockup with the original descriptor" width="420"><span class="cap">Full, descriptor as in the original file (no Beauty), if Beauty is not added to the logo</span></div>
</div>

<h2>Mark and icons</h2>
<div class="row c3">
 <div class="card light"><div class="tile"><img src="framesetu-mark.svg" alt="Mark" width="130"></div><span class="cap">Mark, light backgrounds</span></div>
 <div class="card dark"><div class="tile"><img src="framesetu-mark-dark.svg" alt="Mark, dark" width="130"></div><span class="cap">Mark, dark backgrounds</span></div>
 <div class="card white"><div class="tile"><img src="framesetu-app-icon.svg" alt="App icon" width="120"><img src="icons/icon-maskable-512.png" alt="Maskable icon" width="120" style="border-radius:50%"><img src="icons/apple-touch-icon.png" alt="Apple touch icon" width="120" style="border-radius:22px"></div><span class="cap">App icon · maskable (shown in a circle crop) · Apple touch icon</span></div>
</div>
<div class="row c2" style="margin-top:20px">
 <div class="card white"><div class="tile">
   <div><img src="icons/favicon-16.png" alt="16 px" width="16" height="16"><div class="cap">16</div></div>
   <div><img src="icons/favicon-32.png" alt="32 px" width="32" height="32"><div class="cap">32</div></div>
   <div><img src="icons/favicon-48.png" alt="48 px" width="48" height="48"><div class="cap">48</div></div>
   <div><img class="zoom" src="icons/favicon-16.png" alt="16 px, zoomed" width="128" height="128"><div class="cap">16 px at 8×</div></div>
   <div><img class="zoom" src="icons/favicon-32.png" alt="32 px, zoomed" width="128" height="128"><div class="cap">32 px at 4×</div></div>
 </div><span class="cap">Favicon uses a heavier cut so it holds at 16 px. Same file works in light and dark browser tabs because it sits on its own midnight tile.</span></div>
 <div class="card light" style="gap:0"><div class="tab l"><img src="icons/favicon-16.png" alt="" width="16" height="16">FRAMESETU | Find the artist</div><div class="tab d"><img src="icons/favicon-16.png" alt="" width="16" height="16">FRAMESETU | Find the artist</div><span class="cap" style="padding-top:12px">In a light tab and a dark tab</span></div>
</div>

<h2>Colours</h2>
<div class="sws">${sw}</div>
<p class="note">${facts}. Brackets are decorative, so the 3:1 figure is a comfort target, not a requirement.</p>
</div></body></html>`;
fs.writeFileSync(path.join(ROOT, 'preview.html'), html);
console.log('preview.html written');
