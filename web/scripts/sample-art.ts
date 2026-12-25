/**
 * The drawn placeholder pictures for the sample creator (scripts/seed-sample.ts). They are plainly drawings,
 * each marked "Sample": no photographs of anyone, nothing made by an image generator, nothing downloaded.
 */

export type Scene = { key: string; alt: string; width: number; height: number; svg: string };

/** The same "random" numbers on every run, so running the script again draws the same pictures. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const stops = (colors: string[]) => colors.map((c, i) => `<stop offset="${(i / (colors.length - 1)).toFixed(3)}" stop-color="${c}"/>`).join("");
const vertical = (id: string, colors: string[]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(colors)}</linearGradient>`;
const glow = (id: string, color: string) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="0.95"/><stop offset="0.45" stop-color="${color}" stop-opacity="0.35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const soft = (id: string, by: number) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${by}"/></filter>`;
const n = (v: number) => v.toFixed(1);

/** A hill line across the picture. */
function ridge(seed: number, w: number, h: number, base: number, rise: number, fill: string, steps = 9) {
  const r = random(seed);
  let d = `M0 ${h} L0 ${n(base)}`;
  let x = 0;
  let y = base;
  for (let i = 1; i <= steps; i++) {
    const nx = (w / steps) * i;
    const ny = base - r() * rise;
    d += ` C ${n(x + (nx - x) / 2)} ${n(y)}, ${n(x + (nx - x) / 2)} ${n(ny)}, ${n(nx)} ${n(ny)}`;
    x = nx;
    y = ny;
  }
  return `<path d="${d} L${w} ${h} Z" fill="${fill}"/>`;
}

function bokeh(seed: number, count: number, w: number, h: number, colors: string[], max: number) {
  const r = random(seed);
  return Array.from({ length: count }, () => {
    const size = 6 + r() * max;
    return `<circle cx="${n(r() * w)}" cy="${n(r() * h)}" r="${n(size)}" fill="${colors[Math.floor(r() * colors.length)]}" opacity="${n(0.15 + r() * 0.45)}" filter="url(#bk)"/>`;
  }).join("");
}

/** A standing figure as a plain silhouette, feet at (x, y). */
function figure(x: number, y: number, s: number, fill: string, dress: boolean) {
  const body = dress
    ? `M0 -150 C 26 -146 30 -110 34 -82 L 54 0 L -54 0 L -34 -82 C -30 -110 -26 -146 0 -150 Z`
    : `M0 -150 C 24 -148 32 -126 30 -92 L 22 -78 L 20 0 L 4 0 L 0 -62 L -4 0 L -20 0 L -22 -78 L -30 -92 C -32 -126 -24 -148 0 -150 Z`;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${s})" fill="${fill}"><circle cx="0" cy="-174" r="22"/><path d="${body}"/></g>`;
}

function marigold(x: number, y: number, r: number, outer: string, inner: string) {
  const petals = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 10;
    return `<circle cx="${n(x + Math.cos(a) * r * 0.62)}" cy="${n(y + Math.sin(a) * r * 0.62)}" r="${n(r * 0.46)}" fill="${outer}"/>`;
  }).join("");
  return `${petals}<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.66)}" fill="${inner}"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.26)}" fill="${outer}"/>`;
}

function frame(w: number, h: number, defs: string, body: string, label: string) {
  const size = Math.round(Math.min(w, h) * 0.026);
  const pad = Math.round(size * 1.3);
  const boxW = Math.round(label.length * size * 0.72 + size * 1.8);
  const boxH = Math.round(size * 2.2);
  // Wide pictures are cropped at the sides in the grid, so their mark sits further in.
  const left = w > h ? Math.round(w * 0.085) : pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}${soft("bk", 6)}</defs>${body}
<rect x="${left}" y="${h - pad - boxH}" width="${boxW}" height="${boxH}" rx="${boxH / 2}" fill="#0a1226" opacity="0.62"/>
<text x="${left + boxW / 2}" y="${h - pad - boxH / 2 + size * 0.36}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${size}" font-weight="700" letter-spacing="${n(size * 0.1)}" fill="#ffffff">${label}</text></svg>`;
}

const scene = (key: string, alt: string, width: number, height: number, defs: string, body: string, label = "SAMPLE PHOTO"): Scene => ({
  key,
  alt,
  width,
  height,
  svg: frame(width, height, defs, body, label),
});

function hills(w: number, h: number) {
  const defs = `${vertical("sky", ["#232a52", "#7a4a6d", "#e8708a", "#f2a65e", "#f7dca6"])}${glow("sun", "#fff1c9")}${soft("mist", 22)}`;
  const body = `<rect width="${w}" height="${h}" fill="url(#sky)"/>
<circle cx="${w * 0.64}" cy="${h * 0.47}" r="${h * 0.3}" fill="url(#sun)"/><circle cx="${w * 0.64}" cy="${h * 0.47}" r="${h * 0.075}" fill="#fff4d6"/>
${ridge(11, w, h, h * 0.62, h * 0.16, "#a2566f", 7)}
<rect y="${h * 0.6}" width="${w}" height="${h * 0.05}" fill="#f7dca6" opacity="0.35" filter="url(#mist)"/>
${ridge(29, w, h, h * 0.71, h * 0.14, "#6d3b62", 8)}
${ridge(47, w, h, h * 0.8, h * 0.11, "#3f2a52", 6)}
${ridge(5, w, h, h * 0.88, h * 0.07, "#171a38", 5)}
<path d="M${w * 0.2} ${h * 0.9} C ${w * 0.27} ${h * 0.71}, ${w * 0.45} ${h * 0.71}, ${w * 0.52} ${h * 0.9} Z" fill="#171a38"/>
${figure(w * 0.34, h * 0.765, h / 1100, "#0c0e22", false)}${figure(w * 0.385, h * 0.765, h / 1150, "#0c0e22", true)}`;
  return { defs, body };
}

function mandap(w: number, h: number) {
  const defs = `${vertical("sky", ["#3a1c4a", "#a23c52", "#f2a65e", "#f7dca6"])}${vertical("cloth", ["#b51f3c", "#7d1430"])}${glow("fire", "#ffd27a")}`;
  const posts = [0.14, 0.3, 0.68, 0.84].map((x) => `<rect x="${w * x}" y="${h * 0.3}" width="${w * 0.022}" height="${h * 0.58}" rx="8" fill="#5a2b1c"/><rect x="${w * x + 4}" y="${h * 0.3}" width="${w * 0.006}" height="${h * 0.58}" fill="#d9a35b" opacity="0.6"/>`).join("");
  const flowers = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    const x = w * (0.13 + t * 0.74);
    const y = h * 0.33 + Math.abs(Math.sin(t * Math.PI * 4)) * h * 0.035;
    return marigold(x, y, w * 0.017, i % 2 ? "#f59e1b" : "#f6c445", "#e2630c");
  }).join("");
  const body = `<rect width="${w}" height="${h}" fill="url(#sky)"/>
${ridge(3, w, h, h * 0.74, h * 0.07, "#7c3550", 6)}
<rect y="${h * 0.86}" width="${w}" height="${h * 0.14}" fill="#35172a"/>
<path d="M${w * 0.08} ${h * 0.3} L${w * 0.5} ${h * 0.13} L${w * 0.92} ${h * 0.3} Z" fill="url(#cloth)"/>
<path d="M${w * 0.12} ${h * 0.3} C ${w * 0.2} ${h * 0.42}, ${w * 0.16} ${h * 0.6}, ${w * 0.145} ${h * 0.7} L ${w * 0.11} ${h * 0.3} Z" fill="url(#cloth)" opacity="0.9"/>
<path d="M${w * 0.88} ${h * 0.3} C ${w * 0.8} ${h * 0.42}, ${w * 0.84} ${h * 0.6}, ${w * 0.855} ${h * 0.7} L ${w * 0.89} ${h * 0.3} Z" fill="url(#cloth)" opacity="0.9"/>
${posts}${flowers}
<circle cx="${w * 0.5}" cy="${h * 0.84}" r="${w * 0.2}" fill="url(#fire)"/>
<path d="M${w * 0.5} ${h * 0.77} C ${w * 0.545} ${h * 0.815}, ${w * 0.53} ${h * 0.855}, ${w * 0.5} ${h * 0.86} C ${w * 0.47} ${h * 0.855}, ${w * 0.455} ${h * 0.815}, ${w * 0.5} ${h * 0.77} Z" fill="#ffd27a"/>
<rect x="${w * 0.45}" y="${h * 0.86}" width="${w * 0.1}" height="${h * 0.018}" rx="6" fill="#c9772f"/>
${figure(w * 0.39, h * 0.875, w / 720, "#22102a", false)}${figure(w * 0.61, h * 0.875, w / 740, "#22102a", true)}`;
  return { defs, body };
}

function diyas(w: number, h: number) {
  const defs = `${vertical("night", ["#0b1030", "#2a1c4d", "#4a2147"])}${glow("flame", "#ffb347")}`;
  const lamp = (x: number, y: number, s: number) => `<circle cx="${n(x)}" cy="${n(y - 40 * s)}" r="${n(120 * s)}" fill="url(#flame)"/>
<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})"><path d="M-62 -6 C -54 34, 54 34, 62 -6 C 30 6, -30 6, -62 -6 Z" fill="#a9521f"/><path d="M-62 -6 C -30 6, 30 6, 62 -6 C 30 -18, -30 -18, -62 -6 Z" fill="#e58a3a"/><path d="M0 -78 C 20 -48, 18 -16, 0 -12 C -18 -16, -20 -48, 0 -78 Z" fill="#ffd166"/><path d="M0 -52 C 9 -36, 8 -18, 0 -16 C -8 -18, -9 -36, 0 -52 Z" fill="#fff6d8"/></g>`;
  const rows = [
    [0.66, 0.55, 5],
    [0.74, 0.8, 4],
    [0.86, 1.15, 3],
  ] as const;
  const body = `<rect width="${w}" height="${h}" fill="url(#night)"/>${bokeh(21, 46, w, h * 0.6, ["#ffd166", "#f2a65e", "#e8708a"], 34)}
<rect y="${h * 0.62}" width="${w}" height="${h * 0.38}" fill="#1b0f2e"/>
${rows.map(([y, s, count], row) => Array.from({ length: count }, (_, i) => lamp((w / (count + 1)) * (i + 1) + (row % 2 ? 30 : -20), h * y, (s * w) / 1200)).join("")).join("")}`;
  return { defs, body };
}

function garlands(w: number, h: number) {
  const defs = `${vertical("wall", ["#4a0d24", "#7d1430", "#3a0a1c"])}${glow("lamp", "#ffdf9a")}`;
  const r = random(77);
  const strings = Array.from({ length: 9 }, (_, i) => {
    const x = (w / 9) * i + w / 18;
    const len = h * (0.32 + r() * 0.5);
    const size = w * 0.03;
    let out = `<path d="M${n(x)} 0 L${n(x)} ${n(len)}" stroke="#2f6b3a" stroke-width="3"/>`;
    for (let y = size; y < len; y += size * 1.75) out += marigold(x, y, size, i % 2 ? "#f59e1b" : "#ffd04a", i % 2 ? "#d9480f" : "#f08c00");
    out += `<path d="M${n(x)} ${n(len)} q -18 26 0 52 q 18 -26 0 -52 Z" fill="#3f8f4e"/>`;
    return out;
  }).join("");
  const body = `<rect width="${w}" height="${h}" fill="url(#wall)"/><circle cx="${w * 0.5}" cy="${h * 0.7}" r="${w * 0.55}" fill="url(#lamp)" opacity="0.4"/>${strings}`;
  return { defs, body };
}

function beach(w: number, h: number) {
  const defs = `${vertical("sky", ["#342a63", "#8b4a7c", "#e8708a", "#f2a65e", "#ffd9a0"])}${vertical("sea", ["#b9607a", "#56336b", "#1c1c44"])}${glow("sun", "#ffe7b0")}`;
  const r = random(9);
  const shine = Array.from({ length: 70 }, (_, i) => {
    const t = i / 70;
    const y = h * 0.59 + t * h * 0.4;
    const width = 30 + r() * 180 * (0.3 + t);
    return `<rect x="${n(w * 0.58 - width / 2 + (r() - 0.5) * 160 * (0.4 + t))}" y="${n(y)}" width="${n(width)}" height="${n(3 + t * 5)}" rx="3" fill="#ffd9a0" opacity="${n(0.55 - t * 0.35)}"/>`;
  }).join("");
  const fort = `<g fill="#2a1c45"><path d="M${w * 0.08} ${h * 0.59} L${w * 0.1} ${h * 0.53} L${w * 0.14} ${h * 0.53} L${w * 0.14} ${h * 0.505} L${w * 0.16} ${h * 0.505} L${w * 0.16} ${h * 0.53} L${w * 0.23} ${h * 0.53} L${w * 0.23} ${h * 0.49} L${w * 0.27} ${h * 0.49} L${w * 0.27} ${h * 0.53} L${w * 0.31} ${h * 0.54} L${w * 0.33} ${h * 0.59} Z"/></g>`;
  const body = `<rect width="${w}" height="${h * 0.59}" fill="url(#sky)"/>
<circle cx="${w * 0.58}" cy="${h * 0.55}" r="${h * 0.26}" fill="url(#sun)"/><circle cx="${w * 0.58}" cy="${h * 0.59}" r="${h * 0.1}" fill="#ffe7b0"/>
<rect y="${h * 0.59}" width="${w}" height="${h * 0.41}" fill="url(#sea)"/>${fort}${shine}
<path d="M${w * 0.74} ${h * 0.67} q ${w * 0.05} ${h * 0.035} ${w * 0.11} 0 Z" fill="#191636"/><path d="M${w * 0.8} ${h * 0.67} L${w * 0.8} ${h * 0.56} L${w * 0.85} ${h * 0.65} Z" fill="#191636"/>`;
  return { defs, body };
}

function rangoli(w: number, h: number) {
  const defs = `${vertical("floor", ["#a5512f", "#7a3320"])}${glow("lamp", "#ffd98f")}`;
  const cx = w / 2;
  const cy = h * 0.47;
  const ring = (count: number, radius: number, rx: number, ry: number, fill: string, turn = 0) =>
    Array.from({ length: count }, (_, i) => {
      const a = (360 / count) * i + turn;
      return `<g transform="rotate(${n(a)} ${n(cx)} ${n(cy)})"><ellipse cx="${n(cx)}" cy="${n(cy - radius)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"/></g>`;
    }).join("");
  const u = w / 1200;
  const body = `<rect width="${w}" height="${h}" fill="url(#floor)"/>
<circle cx="${cx}" cy="${cy}" r="${490 * u}" fill="none" stroke="#f7e7c8" stroke-width="${8 * u}" stroke-dasharray="${2 * u} ${30 * u}" stroke-linecap="round"/>
${ring(24, 415 * u, 34 * u, 70 * u, "#f7e7c8")}${ring(16, 340 * u, 58 * u, 108 * u, "#e8708a", 11)}${ring(16, 310 * u, 30 * u, 70 * u, "#ffd04a", 11)}${ring(12, 215 * u, 50 * u, 104 * u, "#2f7f77")}${ring(12, 200 * u, 22 * u, 60 * u, "#f7e7c8")}${ring(8, 100 * u, 42 * u, 78 * u, "#f59e1b", 22)}
<circle cx="${cx}" cy="${cy}" r="${78 * u}" fill="#7d1430"/><circle cx="${cx}" cy="${cy}" r="${150 * u}" fill="url(#lamp)"/><circle cx="${cx}" cy="${cy}" r="${26 * u}" fill="#fff1c9"/>
${[0.14, 0.86].map((x) => [0.1, 0.86].map((y) => marigold(w * x, h * y, 56 * u, "#f59e1b", "#d9480f")).join("")).join("")}`;
  return { defs, body };
}

function cradle(w: number, h: number) {
  const defs = `${vertical("wall", ["#fbe7ea", "#f6d3c4", "#eebda9"])}${vertical("basket", ["#c98a4b", "#8d5a2b"])}`;
  const r = random(41);
  const balloons = [
    [0.14, 0.2, "#e8708a"],
    [0.24, 0.12, "#f2a65e"],
    [0.82, 0.16, "#8fb8c9"],
    [0.9, 0.27, "#e8708a"],
  ] as const;
  const body = `<rect width="${w}" height="${h}" fill="url(#wall)"/><rect y="${h * 0.82}" width="${w}" height="${h * 0.18}" fill="#d99a85"/>
${balloons.map(([x, y, c]) => `<path d="M${w * x} ${h * y + 90} q ${20 - r() * 40} 140 0 260" stroke="#9b6b5d" stroke-width="3" fill="none"/><ellipse cx="${w * x}" cy="${h * y}" rx="${w * 0.062}" ry="${w * 0.08}" fill="${c}"/><ellipse cx="${w * x - 24}" cy="${h * y - 30}" rx="14" ry="24" fill="#ffffff" opacity="0.4"/>`).join("")}
<g stroke="#8d5a2b" stroke-width="${w * 0.022}" fill="none" stroke-linecap="round"><path d="M${w * 0.24} ${h * 0.84} L${w * 0.3} ${h * 0.24} L${w * 0.7} ${h * 0.24} L${w * 0.76} ${h * 0.84}"/></g>
<g stroke="#b8763d" stroke-width="6"><path d="M${w * 0.37} ${h * 0.25} L${w * 0.35} ${h * 0.58}"/><path d="M${w * 0.63} ${h * 0.25} L${w * 0.65} ${h * 0.58}"/></g>
<path d="M${w * 0.32} ${h * 0.58} L${w * 0.68} ${h * 0.58} C ${w * 0.66} ${h * 0.72}, ${w * 0.34} ${h * 0.72}, ${w * 0.32} ${h * 0.58} Z" fill="url(#basket)"/>
<path d="M${w * 0.34} ${h * 0.58} C ${w * 0.4} ${h * 0.52}, ${w * 0.6} ${h * 0.52}, ${w * 0.66} ${h * 0.58} Z" fill="#fff4ea"/>
${Array.from({ length: 13 }, (_, i) => marigold(w * (0.3 + (i / 12) * 0.4), h * 0.24 + Math.sin((i / 12) * Math.PI) * h * 0.04, w * 0.026, i % 2 ? "#f59e1b" : "#e8708a", i % 2 ? "#d9480f" : "#c2255c")).join("")}`;
  return { defs, body };
}

function lanterns(w: number, h: number) {
  const defs = `${vertical("night", ["#081227", "#123049", "#1f4a5a"])}${glow("warm", "#ffbf69")}`;
  const lantern = (x: number, y: number, s: number, c: string) => `<path d="M${n(x)} 0 L${n(x)} ${n(y - 90 * s)}" stroke="#d7c3a0" stroke-width="2" opacity="0.6"/>
<circle cx="${n(x)}" cy="${n(y)}" r="${n(190 * s)}" fill="url(#warm)" opacity="0.75"/>
<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})"><rect x="-30" y="-92" width="60" height="18" rx="6" fill="#3a2418"/><path d="M-34 -76 C -96 -44, -96 44, -34 76 L 34 76 C 96 44, 96 -44, 34 -76 Z" fill="${c}"/><path d="M0 -76 L0 76 M-42 -66 C -60 -20, -60 20, -42 66 M42 -66 C 60 -20, 60 20, 42 66" stroke="#ffe9c2" stroke-width="3" fill="none" opacity="0.55"/><rect x="-30" y="74" width="60" height="16" rx="6" fill="#3a2418"/><path d="M-10 90 L-14 148 M0 90 L0 160 M10 90 L14 148" stroke="#ffd27a" stroke-width="4"/></g>`;
  const u = w / 1200;
  const body = `<rect width="${w}" height="${h}" fill="url(#night)"/>${bokeh(63, 40, w, h, ["#ffd27a", "#f2a65e", "#8fd0d6"], 24)}
${lantern(w * 0.2, h * 0.34, 1.05 * u, "#e8603c")}${lantern(w * 0.52, h * 0.52, 1.6 * u, "#f08c3a")}${lantern(w * 0.83, h * 0.27, 0.95 * u, "#d6456a")}${lantern(w * 0.74, h * 0.72, 0.8 * u, "#f2b23a")}${lantern(w * 0.18, h * 0.69, 0.65 * u, "#d6456a")}
${ridge(8, w, h, h * 0.93, h * 0.04, "#050b18", 6)}`;
  return { defs, body };
}

function mehendi(w: number, h: number) {
  const defs = `${vertical("paper", ["#fbf3e6", "#f1dfc4"])}`;
  const cx = w / 2;
  const cy = h * 0.47;
  const u = w / 1200;
  const ink = "#7a3414";
  const around = (count: number, path: string, turn = 0, filled = false) =>
    Array.from({ length: count }, (_, i) => `<path transform="rotate(${n((360 / count) * i + turn)} ${n(cx)} ${n(cy)}) translate(${n(cx)} ${n(cy)}) scale(${n(u)})" d="${path}" fill="${filled ? ink : "none"}" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`).join("");
  const circles = [70, 130, 250, 270, 400, 500].map((r) => `<circle cx="${cx}" cy="${cy}" r="${r * u}" fill="none" stroke="${ink}" stroke-width="${(r === 270 || r === 400 ? 3 : 7) * u}"/>`).join("");
  const body = `<rect width="${w}" height="${h}" fill="url(#paper)"/>${circles}
${around(16, "M0 -130 C 48 -160, 44 -222, 0 -250 C -44 -222, -48 -160, 0 -130 Z")}${around(16, "M0 -150 C 20 -170, 18 -200, 0 -218 C -18 -200, -20 -170, 0 -150 Z", 0, true)}
${around(12, "M-10 -276 C 70 -290, 92 -382, 18 -394 C -34 -400, -46 -334, -2 -330 C 26 -328, 32 -360, 8 -364")}
${around(32, "M0 -408 C 22 -430, 20 -460, 0 -490 C -20 -460, -22 -430, 0 -408 Z")}
${around(8, "M0 -20 C 26 -34, 26 -56, 0 -68 C -26 -56, -26 -34, 0 -20 Z", 0, true)}<circle cx="${cx}" cy="${cy}" r="${20 * u}" fill="${ink}"/>
${around(24, "M0 -532 m -10 0 a 10 10 0 1 0 20 0 a 10 10 0 1 0 -20 0", 7, true)}`;
  return { defs, body };
}

function monsoon(w: number, h: number) {
  const defs = `${vertical("sky", ["#9fb8b4", "#cfdcd2", "#eef1e6"])}${soft("mist", 34)}`;
  const r = random(17);
  const rain = Array.from({ length: 220 }, () => {
    const x = r() * w;
    const y = r() * h;
    return `<path d="M${n(x)} ${n(y)} l -10 34" stroke="#ffffff" stroke-width="2" opacity="${n(0.2 + r() * 0.35)}"/>`;
  }).join("");
  const mist = (y: number) => `<rect x="-100" y="${n(h * y)}" width="${w + 200}" height="${n(h * 0.07)}" fill="#ffffff" opacity="0.55" filter="url(#mist)"/>`;
  const temple = `<g fill="#1f3f33" transform="translate(${n(w * 0.7)} ${n(h * 0.66)}) scale(${n(h / 1200)})"><rect x="-70" y="-60" width="140" height="80"/><path d="M-86 -60 L0 -120 L86 -60 Z"/><path d="M-34 -100 C -30 -180, -10 -210, 0 -240 C 10 -210, 30 -180, 34 -100 Z"/><path d="M0 -240 L0 -285" stroke="#1f3f33" stroke-width="6"/><path d="M0 -285 L44 -270 L0 -256 Z" fill="#e2630c"/></g>`;
  const body = `<rect width="${w}" height="${h}" fill="url(#sky)"/>
${ridge(13, w, h, h * 0.55, h * 0.2, "#7ea392", 7)}${mist(0.5)}
${ridge(31, w, h, h * 0.68, h * 0.14, "#4f8069", 6)}${temple}${mist(0.66)}
${ridge(53, w, h, h * 0.82, h * 0.1, "#2f604a", 7)}
${ridge(71, w, h, h * 0.93, h * 0.06, "#1b3d2f", 8)}${rain}
${figure(w * 0.3, h * 0.92, h / 1500, "#0f241c", true)}<path transform="translate(${n(w * 0.3)} ${n(h * 0.92 - (200 * h) / 1500)}) scale(${n(h / 1500)})" d="M-84 0 C -70 -66, 70 -66, 84 0 Z M-4 0 L-4 74 L4 74 L4 0 Z" fill="#d6456a"/>`;
  return { defs, body };
}

function confetti(w: number, h: number) {
  const defs = `${vertical("night", ["#0a1226", "#2a1c4d", "#5b2a55"])}${glow("warm", "#f7dca6")}`;
  const r = random(99);
  const colors = ["#f7dca6", "#f2a65e", "#e8708a", "#8fd0d6", "#ffffff"];
  const bits = Array.from({ length: 240 }, () => {
    const x = r() * w;
    const y = r() * h;
    return `<rect x="${n(x)}" y="${n(y)}" width="${n(8 + r() * 14)}" height="${n(5 + r() * 8)}" rx="2" fill="${colors[Math.floor(r() * colors.length)]}" opacity="${n(0.45 + r() * 0.55)}" transform="rotate(${n(r() * 180)} ${n(x)} ${n(y)})"/>`;
  }).join("");
  const people = [0.2, 0.34, 0.5, 0.65, 0.8].map((x, i) => figure(w * x, h * (0.98 + (i % 2) * 0.02), (h / 900) * (i === 2 ? 1.18 : 1), "#060a18", i % 2 === 1)).join("");
  const body = `<rect width="${w}" height="${h}" fill="url(#night)"/><circle cx="${w * 0.5}" cy="${h * 0.58}" r="${h * 0.55}" fill="url(#warm)" opacity="0.8"/>${bits}${people}`;
  return { defs, body };
}

/** The sample creator's photos, in the order their page shows them. The first is also their cover. */
export function samplePhotos(): Scene[] {
  const draw = (key: string, alt: string, w: number, h: number, make: (w: number, h: number) => { defs: string; body: string }) => {
    const { defs, body } = make(w, h);
    return scene(key, alt, w, h, defs, body);
  };
  return [
    draw("hills", "Sample drawing: a couple on a hill at golden hour", 1800, 1200, hills),
    draw("mandap", "Sample drawing: wedding mandap with marigolds at sunset", 1200, 1500, mandap),
    draw("diyas", "Sample drawing: rows of lit diyas in the evening", 1200, 1500, diyas),
    draw("garlands", "Sample drawing: marigold garlands on a maroon wall", 1200, 1500, garlands),
    draw("beach", "Sample drawing: the sea and a fort at dusk", 1800, 1200, beach),
    draw("rangoli", "Sample drawing: a rangoli at the doorway", 1200, 1500, rangoli),
    draw("cradle", "Sample drawing: a decorated cradle for a baby shower", 1200, 1500, cradle),
    draw("lanterns", "Sample drawing: paper lanterns at night", 1200, 1500, lanterns),
    draw("mehendi", "Sample drawing: a round mehendi pattern", 1200, 1500, mehendi),
    draw("monsoon", "Sample drawing: green hills and a temple in the rain", 1800, 1200, monsoon),
    draw("confetti", "Sample drawing: a family celebrating under confetti", 1200, 1500, confetti),
  ];
}

/** Pictures for the sample video links, drawn like the photos. */
export function samplePosters(): Scene[] {
  const poster = (key: string, make: (w: number, h: number) => { defs: string; body: string }) => {
    const { defs, body } = make(1280, 720);
    return scene(key, "", 1280, 720, defs, body, "SAMPLE VIDEO");
  };
  return [poster("film-wedding", mandap), poster("film-celebration", confetti), poster("film-coast", beach)];
}

/** A simple mark for the sample business. */
export function sampleLogo(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs>${vertical("g", ["#f7dca6", "#f2a65e", "#e8708a"])}</defs>
<rect width="512" height="512" fill="url(#g)"/><circle cx="330" cy="178" r="46" fill="#fff6dd"/>
<path d="M40 372 L176 196 L256 296 L312 236 L472 372 Z" fill="#0a1226"/>
<text x="256" y="430" text-anchor="middle" font-family="Arial, sans-serif" font-size="42" font-weight="700" letter-spacing="7" fill="#0a1226">SAHYADRI</text></svg>`;
}
