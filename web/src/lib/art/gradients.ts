/**
 * Generated placeholder art: CSS gradients, never photographs and never AI images. They stand in for
 * real work samples and place pictures until creators upload their own (PLACEHOLDERS.md, `demo.art`).
 * The look comes from the approved preview (design/homepage-preview/Main.dc.html). Every tile that
 * uses one is labelled as demo data in development and staging.
 */

/** Gradients by art key. Warm on purpose: they stand in for photographs, not for people. */
export const ART: Record<string, string> = {
  cinematic:
    "radial-gradient(60% 45% at 70% 28%,#F2A65A 0%,rgba(242,166,90,0) 70%),linear-gradient(0deg,#06161B 0 20%,transparent 20%),linear-gradient(180deg,#0E2A33 0%,#1B4A55 48%,#C97B3F 100%)",
  candid:
    "radial-gradient(50% 50% at 30% 28%,#FFE7B5,rgba(255,231,181,0) 72%),linear-gradient(160deg,#F3D9B1,#E7B98A 55%,#B9774B)",
  traditional:
    "radial-gradient(40% 40% at 50% 38%,#F6C453,rgba(246,196,83,0) 70%),linear-gradient(170deg,#7A1220,#A3202F 50%,#4A0B14)",
  editorial:
    "radial-gradient(20% 20% at 68% 36%,#D6362B 0%,rgba(214,54,43,0) 72%),linear-gradient(115deg,#E9E9E6 0 48%,#1C1C1C 48% 100%)",
  minimal:
    "radial-gradient(60% 40% at 50% 62%,rgba(0,0,0,.13),transparent 70%),linear-gradient(180deg,#F4EFE6,#E3DBCC)",
  luxury:
    "radial-gradient(40% 30% at 62% 30%,rgba(159,171,194,.95),transparent 70%),linear-gradient(160deg,#1B1F21,#0A0C0D 60%,#2A2217)",
  natural:
    "radial-gradient(45% 40% at 28% 28%,#F7F0C8,transparent 70%),linear-gradient(170deg,#C5D1A4,#8FA26B 55%,#4E6A47)",
  creative:
    "radial-gradient(50% 40% at 70% 30%,#FF8FB1,transparent 65%),linear-gradient(150deg,#3D2B8E,#7B3FA8 55%,#E0568A)",
  nat_mu:
    "radial-gradient(50% 45% at 40% 35%,#F8DCCB,transparent 70%),linear-gradient(170deg,#EAC3AE,#D6A58C 60%,#B98169)",
  glam: "radial-gradient(45% 40% at 60% 30%,#FFD9C2,transparent 65%),linear-gradient(160deg,#C97B84,#8C3A55 55%,#3E1830)",
  hdbridal:
    "radial-gradient(55% 45% at 50% 32%,#FFFFFF,transparent 70%),linear-gradient(170deg,#F7E9E4,#EBCFC8 60%,#D8AFA6)",
  airbrush:
    "radial-gradient(50% 50% at 35% 30%,#FDEBF0,transparent 70%),linear-gradient(165deg,#F3D3DC,#E0AFC0 60%,#C98CA3)",
  tradbridal:
    "radial-gradient(40% 35% at 50% 35%,#F1C76B,transparent 70%),linear-gradient(170deg,#9E1B32,#C13A3A 55%,#5C0F1D)",
  minbridal:
    "radial-gradient(60% 40% at 50% 55%,rgba(0,0,0,.10),transparent 70%),linear-gradient(180deg,#F6EFE9,#E5D8CB)",
};

export const ART_KEYS = Object.keys(ART);

/** Which art a style uses, by the style's slug in the database. */
const STYLE_ART: Record<string, string> = {
  cinematic: "cinematic",
  traditional: "traditional",
  candid: "candid",
  editorial: "editorial",
  minimal: "minimal",
  luxury: "luxury",
  creative: "creative",
  natural: "natural",
  "natural-makeup": "nat_mu",
  "glam-makeup": "glam",
  "hd-bridal": "hdbridal",
  airbrush: "airbrush",
  "traditional-bridal": "tradbridal",
  "minimal-bridal": "minbridal",
};

/** A small stable number from text, so the same name always gets the same art. */
export function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function artKeyForStyle(slug: string): string {
  return STYLE_ART[slug] ?? (ART_KEYS[hashText(slug) % ART_KEYS.length] as string);
}

export function artForKey(key: string): string {
  return ART[key] ?? (ART.cinematic as string);
}

/** Three art keys for a creator's picture strip: stable per creator, all different. */
export function artKeysForCreator(slug: string): [string, string, string] {
  const start = hashText(slug);
  const a = ART_KEYS[start % ART_KEYS.length] as string;
  const b = ART_KEYS[(start + 5) % ART_KEYS.length] as string;
  const c = ART_KEYS[(start + 9) % ART_KEYS.length] as string;
  return [a, b, c];
}

// ---- Place tiles: little landscapes -------------------------------------------------------------

/** [sky top, sky bottom, orb colour, orb x %, orb y %, land colour, land height %, hill colour] */
type Scene = [string, string, string, number, number, string, number, string];

const SCENES: Record<string, Scene> = {
  alibag: ["#1B3A4B", "#F2A65A", "#FFE2B0", 70, 62, "#0B2530", 22, "#12303B"],
  panvel: ["#162447", "#E07A5F", "#FFD6A5", 30, 58, "#0D1424", 18, "#1A2142"],
  kharghar: ["#2F4858", "#9BC4A8", "#FFF1C1", 75, 36, "#274C3F", 24, "#33604F"],
  pen: ["#CFE3C0", "#7FA36B", "#FFFBE0", 25, 30, "#4C7A45", 26, "#5E8E55"],
  karjat: ["#6C8FA3", "#D7E3E8", "#FFFFFF", 55, 38, "#3C5A4A", 22, "#4C6E5C"],
  khopoli: ["#4B5D73", "#A7B6C5", "#E8EEF5", 65, 30, "#2B3A46", 20, "#364857"],
  roha: ["#F4C98B", "#F7E4C4", "#FFF7E6", 40, 50, "#9A6B3A", 22, "#B27F47"],
  mahad: ["#8A5A2B", "#E3B873", "#FFE9B8", 70, 44, "#4A3018", 24, "#5E3F20"],
  murud: ["#0F7C8C", "#F2B880", "#FFF0D2", 28, 60, "#0A4F5A", 24, "#0C6370"],
  uran: ["#3A2A5E", "#E58AA1", "#FFD1DC", 60, 56, "#1B1230", 20, "#271B46"],
  mumbai: ["#0D1B3A", "#C97B3F", "#FFE08A", 50, 52, "#070D1D", 26, "#0B1530"],
  "navi-mumbai": ["#1F3B5C", "#8FB7D1", "#FFFFFF", 35, 34, "#14283E", 20, "#1B3550"],
  thane: ["#3E5C76", "#EAC9A0", "#FFF2DA", 68, 46, "#26384A", 22, "#304658"],
  palghar: ["#5B8E7D", "#F2D6A2", "#FFF6DC", 30, 40, "#2E5548", 24, "#3B6A5B"],
  pune: ["#6A4C93", "#F6BD60", "#FFF3C4", 62, 52, "#2F2142", 22, "#3E2C57"],
  satara: ["#355E3B", "#C9D98B", "#FFFBE6", 40, 32, "#1F3D24", 26, "#2A5130"],
  ratnagiri: ["#0B6E80", "#F4A261", "#FFE9C6", 72, 58, "#073F4B", 22, "#0A5666"],
};

const FALLBACK_SCENES = Object.values(SCENES);

function sceneCss([top, bot, orb, ox, oy, land, lh, hill]: Scene): string {
  return (
    `radial-gradient(circle at ${ox}% ${oy}%,${orb} 0 5.5%,transparent 6%),` +
    `radial-gradient(45% 32% at ${ox}% ${oy}%,${orb}66,transparent 70%),` +
    `radial-gradient(130% 34% at ${100 - ox}% 104%,${hill} 0 96%,transparent 100%),` +
    `linear-gradient(0deg,${land} 0 ${lh}%,transparent ${lh}%),` +
    `linear-gradient(180deg,${top},${bot})`
  );
}

/** A little landscape for a place tile. Unknown places get one of the existing scenes. */
export function placeArt(slug: string): string {
  const scene = SCENES[slug] ?? FALLBACK_SCENES[hashText(slug) % FALLBACK_SCENES.length];
  return sceneCss(scene as Scene);
}
