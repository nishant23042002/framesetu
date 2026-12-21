import { describe, expect, it } from "vitest";
import {
  SCRIM_NARROW,
  SCRIM_WIDE,
  TEXT_ZONES,
  scrimCss,
  scrimOpacityAt,
  worstContrast,
  composite,
} from "@/lib/about/scrim";
import { contrastRatio, parseColour } from "@/lib/color/contrast";

const WHITE: [number, number, number] = [255, 255, 255];
const BLACK: [number, number, number] = [0, 0, 0];
const LIGHT = "#F1F4FA";
const MIST = "#B9C5DE";

/** Worst case, not average: a pure white and a pure black photograph under the scrim. */
describe("Our Story opening band scrim", () => {
  const cases = [
    { name: "375px phone", spec: SCRIM_NARROW, zones: TEXT_ZONES.narrow },
    { name: "1920px desktop", spec: SCRIM_WIDE, zones: TEXT_ZONES.wide },
  ];

  for (const { name, spec, zones } of cases) {
    for (const [photoName, photo] of [
      ["pure white", WHITE],
      ["pure black", BLACK],
    ] as const) {
      it(`keeps the light text at 4.5:1 or better over a ${photoName} photograph on a ${name}`, () => {
        expect(worstContrast(spec, zones.light, photo, LIGHT)).toBeGreaterThanOrEqual(4.5);
      });
      it(`keeps the mist text at 4.5:1 or better over a ${photoName} photograph on a ${name}`, () => {
        expect(worstContrast(spec, zones.mist, photo, MIST)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("falls back to plain midnight when the picture does not load", () => {
    // no photograph: the solid midnight under the gradient is what the text sits on
    const midnight = parseColour("#0A1226").rgb;
    expect(contrastRatio(parseColour(LIGHT).rgb, midnight)).toBeGreaterThan(16);
    expect(contrastRatio(parseColour(MIST).rgb, midnight)).toBeGreaterThan(10);
  });

  it("is darker toward the text than away from it", () => {
    expect(scrimOpacityAt(SCRIM_WIDE, 0.1, 0.1)).toBeGreaterThan(scrimOpacityAt(SCRIM_WIDE, 0.9, 0.9));
    expect(scrimOpacityAt(SCRIM_NARROW, 0.5, 0.1)).toBeGreaterThan(scrimOpacityAt(SCRIM_NARROW, 0.5, 0.95));
    expect(composite(WHITE, 1)).toEqual([10, 18, 38]);
  });

  it("is made in CSS, from the same numbers", () => {
    expect(scrimCss(SCRIM_NARROW)).toMatch(/^linear-gradient\(0deg,/);
    expect(scrimCss(SCRIM_WIDE).match(/linear-gradient/g)).toHaveLength(2);
  });
});
