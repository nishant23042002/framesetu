import { contrastRatio, parseColour, type Rgb } from "@/lib/color/contrast";

/**
 * The scrim over the Our Story opening band: a midnight (#0A1226) gradient made in CSS, strongest behind
 * the text, laid over a solid midnight background colour (so the text stays readable if the picture fails
 * to load) and over whatever photograph is there. It is never baked into an image file (prompt 6A.4).
 *
 * The stops live here, in one place, and are used twice: the page turns them into CSS, and
 * tests/unit/about-scrim.test.ts uses the same numbers to compute the worst-case contrast of the text
 * over a pure white and a pure black photograph, on a 375px phone and at 1920px.
 *
 * A stop is [position 0..1, opacity]. "Horizontal" runs left to right; "vertical" runs from the bottom up.
 */
export const SCRIM_COLOUR = "#0A1226";

export type ScrimSpec = {
  horizontal?: [number, number][];
  vertical: [number, number][];
};

/** Wide layout (tablet and up): text sits bottom-left, so it is darkest at the left and bottom. */
export const SCRIM_WIDE: ScrimSpec = {
  horizontal: [
    [0, 0.9],
    [0.4, 0.84],
    [0.74, 0.4],
    [1, 0.1],
  ],
  vertical: [
    [0, 0.92],
    [0.42, 0.55],
    [0.74, 0],
  ],
};

/** Phone layout: the text is the full width, so only the bottom-up gradient is used, and it is stronger. */
export const SCRIM_NARROW: ScrimSpec = {
  vertical: [
    [0, 0.94],
    [0.52, 0.88],
    [0.82, 0.32],
    [1, 0.1],
  ],
};

const rgb = (opacity: number) => `rgb(10 18 38 / ${opacity})`;

function css(angle: string, stops: [number, number][]): string {
  return `linear-gradient(${angle}, ${stops.map(([p, a]) => `${rgb(a)} ${Math.round(p * 100)}%`).join(", ")})`;
}

/** The CSS `background` value for a scrim. */
export function scrimCss(spec: ScrimSpec): string {
  const layers = [];
  if (spec.horizontal) layers.push(css("90deg", spec.horizontal));
  layers.push(css("0deg", spec.vertical));
  return layers.join(", ");
}

function at(stops: [number, number][], p: number): number {
  const x = Math.max(0, Math.min(1, p));
  for (let i = 1; i < stops.length; i++) {
    const [p0, a0] = stops[i - 1] as [number, number];
    const [p1, a1] = stops[i] as [number, number];
    if (x <= p1) return a0 + ((a1 - a0) * (x - p0)) / (p1 - p0);
  }
  return (stops[stops.length - 1] as [number, number])[1];
}

/** Opacity of the scrim at a point: x from the left (0..1), y measured up from the bottom (0..1). */
export function scrimOpacityAt(spec: ScrimSpec, x: number, yFromBottom: number): number {
  const h = spec.horizontal ? at(spec.horizontal, x) : 0;
  const v = at(spec.vertical, yFromBottom);
  return 1 - (1 - h) * (1 - v);
}

/** The colour a photograph pixel shows once the scrim is over it. */
export function composite(photo: Rgb, opacity: number): Rgb {
  const m = parseColour(SCRIM_COLOUR).rgb;
  return [0, 1, 2].map((i) => Math.round(photo[i]! * (1 - opacity) + m[i]! * opacity)) as Rgb;
}

/** A rectangle of the band: x from the left and y up from the bottom, both as fractions of the band. */
export type Zone = { x: [number, number]; y: [number, number] };

/**
 * Where the text sits in the band, as fractions, for the two layouts. These are measured on the real page
 * by tests/e2e/about.spec.ts, which fails if any text leaves its zone, so the numbers here cannot drift.
 */
export const TEXT_ZONES = {
  wide: {
    /** Eyebrow and the italic word are mist; the headline and the sub-line are the light text colour. */
    light: { x: [0, 0.62], y: [0.05, 0.62] } satisfies Zone,
    mist: { x: [0, 0.4], y: [0.3, 0.68] } satisfies Zone,
  },
  narrow: {
    light: { x: [0, 1], y: [0.04, 0.6] } satisfies Zone,
    mist: { x: [0, 1], y: [0.2, 0.6] } satisfies Zone,
  },
} as const;

/** The lowest contrast of `textColour` over `photo` anywhere in the zone (sampled on a fine grid). */
export function worstContrast(spec: ScrimSpec, zone: Zone, photo: Rgb, textColour: string): number {
  const text = parseColour(textColour).rgb;
  let worst = Infinity;
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= steps; j++) {
      const x = zone.x[0] + ((zone.x[1] - zone.x[0]) * i) / steps;
      const y = zone.y[0] + ((zone.y[1] - zone.y[0]) * j) / steps;
      const ratio = contrastRatio(text, composite(photo, scrimOpacityAt(spec, x, y)));
      if (ratio < worst) worst = ratio;
    }
  }
  return worst;
}
