import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The header's glass is see-through, so the colour behind a letter depends on the page under it. This
 * checks the worst cases: every glass colour laid over pure white and over pure black (no page is lighter
 * or darker), against the text that sits on it. Text must stay at 4.5:1 or better in both themes.
 * Blur only averages what is behind the glass, so these two extremes bound every real page.
 */
const styles = join(__dirname, "..", "..", "src", "styles");
const header = readFileSync(join(styles, "header.css"), "utf8");
const tokens = readFileSync(join(styles, "tokens.css"), "utf8");

type RGB = [number, number, number];

const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]: RGB) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const ratio = (a: RGB, b: RGB) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};
const hexToRgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;

/** The declarations of the first block whose selector list matches. */
function block(css: string, selector: RegExp): string {
  const match = css.match(selector);
  if (!match) throw new Error(`block not found: ${selector}`);
  return match[1]!;
}
const LIGHT = /:root,\s*\[data-theme="light"\]\s*\{([^}]*)\}/;
const DARK = /\[data-theme="dark"\]\s*\{([^}]*)\}/;

function glass(decls: string, name: string): { rgb: RGB; alpha: number } {
  const m = decls.match(new RegExp(`${name}:\\s*rgb\\((\\d+) (\\d+) (\\d+) / ([\\d.]+)\\)`));
  if (!m) throw new Error(`glass colour not found: ${name}`);
  return { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], alpha: Number(m[4]) };
}
function token(decls: string, name: string): RGB {
  const m = decls.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token not found: ${name}`);
  return hexToRgb(m[1]!);
}
const over = ({ rgb, alpha }: { rgb: RGB; alpha: number }, backdrop: number): RGB =>
  rgb.map((c) => c * alpha + backdrop * (1 - alpha)) as RGB;

describe.each([
  ["light", LIGHT],
  ["dark", DARK],
] as const)("glass in the %s theme", (_theme, selector) => {
  const glassVars = block(header, selector);
  const tokenVars = block(tokens, selector);
  const ink = token(tokenVars, "--ink");
  const muted = token(tokenVars, "--muted");
  const accent = token(tokenVars, "--accent-text");

  it.each([
    ["the capsule", "--hdr-glass"],
    ["the capsule once the page has scrolled", "--hdr-glass-strong"],
  ])("keeps the link and button text readable on %s, over a white or a black page", (_label, name) => {
    for (const backdrop of [255, 0]) {
      const behind = over(glass(glassVars, name), backdrop);
      expect(
        ratio(ink, behind),
        `${name} over ${backdrop === 255 ? "white" : "black"}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps every kind of text readable on the menu and the search palette, over white or black", () => {
    for (const backdrop of [255, 0]) {
      const behind = over(glass(glassVars, "--hdr-sheet"), backdrop);
      const where = backdrop === 255 ? "white" : "black";
      expect(ratio(ink, behind), `ink over ${where}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(muted, behind), `muted over ${where}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(accent, behind), `accent text over ${where}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
