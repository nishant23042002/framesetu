/**
 * Colour maths (WCAG 2.2) and the contrast checks for the design tokens.
 * Used by tests/unit/contrast.test.ts, which fails the build if a token pair drops below its
 * limit, and by the developer-only style guide, which prints the same table.
 */
export type Rgb = [number, number, number];
export type Colour = { rgb: Rgb; alpha: number };

export function parseColour(value: string): Colour {
  const v = value.trim().toLowerCase();
  const hex = v.match(/^#([0-9a-f]{6})$/);
  if (hex?.[1]) {
    const n = hex[1];
    return {
      rgb: [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)],
      alpha: 1,
    };
  }
  const fn = v.match(/^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([\d.]+)\s*)?\)$/);
  if (fn) {
    return {
      rgb: [Number(fn[1]), Number(fn[2]), Number(fn[3])],
      alpha: fn[4] === undefined ? 1 : Number(fn[4]),
    };
  }
  throw new Error(`Unsupported colour: ${value}`);
}

/** Lays a (possibly transparent) colour over an opaque background. */
export function over(fg: Colour, bg: Rgb): Rgb {
  return [0, 1, 2].map((i) => Math.round(fg.rgb[i]! * fg.alpha + bg[i]! * (1 - fg.alpha))) as Rgb;
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export type TokenSet = Record<string, string>;
export type Tokens = { light: TokenSet; dark: TokenSet; shared: TokenSet };

function declarations(block: string): TokenSet {
  const out: TokenSet = {};
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]!] = m[2]!.trim();
  return out;
}

/** Reads the three blocks of src/styles/tokens.css: light (also the :root default), dark, and shared. */
export function parseTokens(css: string): Tokens {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const light = stripped.match(/:root,\s*\[data-theme="light"\]\s*\{([^}]*)\}/);
  const dark = stripped.match(/\[data-theme="dark"\]\s*\{([^}]*)\}/);
  const shared = stripped.match(/(?:^|\})\s*:root\s*\{([^}]*)\}/);
  if (!light?.[1] || !dark?.[1] || !shared?.[1])
    throw new Error("tokens.css does not have the expected blocks");
  return { light: declarations(light[1]), dark: declarations(dark[1]), shared: declarations(shared[1]) };
}

export type Check = {
  label: string;
  /** token name of the foreground, without the leading dashes */
  fg: string;
  bg: string;
  /** 4.5 for text, 3 for edges, focus rings and decoration */
  min: number;
  kind: "text" | "edge" | "decorative";
};

const SURFACES = ["surface", "surface-2", "card"] as const;

export const MODE_CHECKS: Check[] = [
  ...(["ink", "muted", "accent-text", "danger", "ok", "warn"] as const).flatMap((fg) =>
    SURFACES.map((bg): Check => ({ label: `${fg} on ${bg}`, fg, bg, min: 4.5, kind: "text" })),
  ),
  { label: "button text on button", fg: "btn-fg", bg: "btn-bg", min: 4.5, kind: "text" },
  ...SURFACES.map((bg): Check => ({
    label: `focus ring (accent-text) on ${bg}`,
    fg: "accent-text",
    bg,
    min: 3,
    kind: "edge",
  })),
  { label: "field border on card", fg: "field-border", bg: "card", min: 3, kind: "edge" },
  { label: "field border on surface", fg: "field-border", bg: "surface", min: 3, kind: "edge" },
  { label: "bracket on surface (decorative)", fg: "bracket", bg: "surface", min: 3, kind: "decorative" },
];

export const SHARED_CHECKS: Check[] = [
  { label: "on-midnight text on midnight", fg: "on-midnight", bg: "midnight", min: 4.5, kind: "text" },
  { label: "mist text on midnight", fg: "mist", bg: "midnight", min: 4.5, kind: "text" },
  { label: "platinum (brackets) on midnight", fg: "platinum", bg: "midnight", min: 3, kind: "decorative" },
];

export type CheckResult = Check & { mode: "light" | "dark" | "both"; ratio: number; pass: boolean };

function run(
  check: Check,
  mode: CheckResult["mode"],
  lookup: (name: string) => string,
  page: Rgb,
): CheckResult {
  const bg = over(parseColour(lookup(check.bg)), page);
  const fg = over(parseColour(lookup(check.fg)), bg);
  const ratio = contrastRatio(fg, bg);
  return { ...check, mode, ratio, pass: ratio >= check.min };
}

/** Every check, for both modes. */
export function contrastReport(css: string): CheckResult[] {
  const t = parseTokens(css);
  const results: CheckResult[] = [];
  for (const mode of ["light", "dark"] as const) {
    const set = { ...t.shared, ...t[mode] };
    const lookup = (name: string) => {
      const v = set[`--${name}`];
      if (v === undefined) throw new Error(`Missing token --${name} in ${mode}`);
      return v;
    };
    const page = parseColour(lookup("surface")).rgb;
    for (const check of MODE_CHECKS) results.push(run(check, mode, lookup, page));
  }
  const lookup = (name: string) => {
    const v = t.shared[`--${name}`];
    if (v === undefined) throw new Error(`Missing shared token --${name}`);
    return v;
  };
  for (const check of SHARED_CHECKS)
    results.push(run(check, "both", lookup, parseColour(lookup("midnight")).rgb));
  return results;
}
