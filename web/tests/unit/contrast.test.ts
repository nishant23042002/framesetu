import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastReport, contrastRatio, parseColour, over, parseTokens } from "@/lib/color/contrast";

const css = readFileSync(join(__dirname, "..", "..", "src", "styles", "tokens.css"), "utf8");

describe("colour maths", () => {
  it("matches the WCAG reference values", () => {
    const black = parseColour("#000000").rgb;
    const white = parseColour("#ffffff").rgb;
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5);
    expect(contrastRatio(white, white)).toBeCloseTo(1, 5);
  });

  it("blends a transparent colour over its background", () => {
    const half = over(parseColour("rgb(0 0 0 / 0.5)"), [255, 255, 255]);
    expect(half).toEqual([128, 128, 128]);
  });
});

describe("design tokens (src/styles/tokens.css)", () => {
  const tokens = parseTokens(css);

  it("defines the same tokens in light and dark", () => {
    expect(Object.keys(tokens.dark).sort()).toEqual(Object.keys(tokens.light).sort());
  });

  it("uses the approved Midnight Platinum values", () => {
    expect(tokens.light["--surface"]).toBe("#f5f6f8");
    expect(tokens.light["--ink"]).toBe("#0a1224");
    expect(tokens.light["--accent-text"]).toBe("#46557a");
    expect(tokens.light["--bracket"]).toBe("#7c89a6");
    expect(tokens.dark["--surface"]).toBe("#0a1226");
    expect(tokens.dark["--ink"]).toBe("#f1f4fa");
    expect(tokens.dark["--accent-text"]).toBe("#b9c5de");
    expect(tokens.dark["--bracket"]).toBe("#9fabc2");
  });

  const report = contrastReport(css);

  it("checks both modes", () => {
    expect(report.some((r) => r.mode === "light")).toBe(true);
    expect(report.some((r) => r.mode === "dark")).toBe(true);
  });

  it.each(report.map((r) => [`${r.mode}: ${r.label}`, r] as const))("%s", (_name, r) => {
    expect(
      r.ratio,
      `${r.label} (${r.mode}) is ${r.ratio.toFixed(2)}:1, needs ${r.min}:1`,
    ).toBeGreaterThanOrEqual(r.min);
  });

  it("keeps every text pair at 4.5:1 or better", () => {
    for (const r of report.filter((x) => x.kind === "text")) expect(r.ratio).toBeGreaterThanOrEqual(4.5);
  });
});
