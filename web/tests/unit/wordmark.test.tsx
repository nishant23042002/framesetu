import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Wordmark } from "@/components/brand/Wordmark";
import { CRAFT_FRAMES } from "@/components/brand/wordmark-crafts";

const css = readFileSync(join(__dirname, "..", "..", "src", "styles", "logo.css"), "utf8");

/** Bounds of an absolute SVG path made of M L H V Q C Z (what the generator writes). Control points are included, so it is a safe outer box. */
function bounds(d: string) {
  const xs: number[] = [];
  const ys: number[] = [];
  let x = 0;
  let y = 0;
  for (const [, cmd, args] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const n = (args ?? "")
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    if (cmd === "H") x = n[0]!;
    else if (cmd === "V") y = n[0]!;
    else if (cmd !== "Z") {
      for (let i = 0; i < n.length; i += 2) {
        x = n[i]!;
        y = n[i + 1]!;
        xs.push(x);
        ys.push(y);
      }
      continue;
    }
    xs.push(x);
    ys.push(y);
  }
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

describe("the living logo", () => {
  const html = renderToStaticMarkup(<Wordmark label="FRAMESETU" animated />);

  it("draws nine letters, each its own piece, inside one group that can black out at the shutter", () => {
    expect(html.match(/class="wm-l"/g)).toHaveLength(9);
    expect(html).toContain("--i:0");
    expect(html).toContain("--i:8");
    expect(html).toContain('class="wm-letters"');
  });

  it("carries the four crafts as film frames, in order, and only when animated", () => {
    expect([...html.matchAll(/data-craft="(\w+)"/g)].map((m) => m[1])).toEqual([
      "photo",
      "film",
      "beauty",
      "salon",
    ]);
    expect(CRAFT_FRAMES.map((f) => f.label)).toEqual(["PHOTOGRAPHY", "FILMS", "MAKEUP", "SALON"]);
    const plain = renderToStaticMarkup(<Wordmark label="FRAMESETU" />);
    for (const marker of ["wm-film", "wm-reel", "wm-flash", "wm-craft", "data-wm"])
      expect(plain).not.toContain(marker);
  });

  it("has no dotted film edges and no frame borders around the crafts", () => {
    expect(html).not.toMatch(/wm-perf|wm-frame/);
    expect(css).not.toMatch(/wm-perf/);
    // Inside the reel there is only each craft's icon and label (the Films icon has a rect of its own, so look for
    // what the borders used: a faint outline).
    const reel = html.slice(html.indexOf('class="wm-reel"'));
    expect(reel).not.toContain("stroke-opacity");
  });

  it("keeps every label inside the letters' footprint with room to spare, and its capitals centred on the wordmark's", () => {
    for (const frame of CRAFT_FRAMES) {
      const b = bounds(frame.outline);
      expect(b.left, `${frame.label} left`).toBeGreaterThan(247 + 24);
      expect(b.right, `${frame.label} right`).toBeLessThan(1364 - 24);
      expect(b.top, `${frame.label} top`).toBeGreaterThan(350);
      expect(b.bottom, `${frame.label} bottom`).toBeLessThan(455);
      // The capitals are 70 tall (letters with a bowl overshoot a unit or two) and centred on y 402.5.
      expect((b.top + b.bottom) / 2, `${frame.label} centre`).toBeCloseTo(402.5, 0);
      expect(b.bottom - b.top, `${frame.label} height`).toBeGreaterThan(69);
      expect(b.bottom - b.top, `${frame.label} height`).toBeLessThan(74);
    }
  });

  it("has no flowing shine, wave or typing cursor", () => {
    expect(html).not.toMatch(/wm-shine|wm-caret/);
    expect(css).not.toMatch(/wm-shine|wm-wave|caret/i);
  });

  it("uses no repeated ids when the logo is used twice on a page", () => {
    const two = renderToStaticMarkup(
      <>
        <Wordmark label="a" animated />
        <Wordmark label="b" animated />
      </>,
    );
    const ids = [...two.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("runs the whole strip on one 16 second loop, and steps it one pitch at a time", () => {
    for (const name of ["tl", "br"]) expect(css).toMatch(new RegExp(`wm-crafts-${name} 16s`));
    for (const name of ["letters", "film", "flash", "reel"])
      expect(css).toMatch(new RegExp(`wm-crafts-${name} 16s`));
    const reel = css.match(/@keyframes wm-crafts-reel \{([\s\S]*?)\n\}\n/)![1]!;
    const steps = [...reel.matchAll(/translateY\((-?\d+)px\)/g)].map((m) => Number(m[1]));
    // 140 is the pitch: in from below, one step per craft, and out at the top.
    expect(new Set(steps)).toEqual(new Set([140, 0, -140, -280, -420, -560]));
  });

  it("brings the letters back and ends the strip after the same number of milliseconds it was planned for", () => {
    const at = (_name: string, ms: number) => `${((ms / 16000) * 100).toFixed(4).replace(/\.?0+$/, "")}%`;
    const letters = css.match(/@keyframes wm-crafts-letters \{([\s\S]*?)\n\}\n/)![1]!;
    expect(letters).toContain(at("letters", 300)); // black out at the first shutter
    expect(letters).toContain(at("letters", 5450)); // back at the second
  });

  it("has a reduced-motion rule that leaves the logo still", () => {
    const rule = css.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*)\}\s*$/)![1]!;
    for (const part of [".wm-b", ".wm-l", ".wm-letters", ".wm-film", ".wm-flash", ".wm-reel"]) {
      expect(rule).toContain(part);
    }
    expect(rule).toContain("animation: none !important");
  });

  it("brings the first strip in soon after the name has typed itself in", () => {
    const start = Number(css.match(/--wm-loop-start: (\d+)ms/)![1]);
    expect(start).toBeLessThanOrEqual(3600);
    expect(start).toBeGreaterThanOrEqual(2600); // the typing takes about 2.2 s, and the name should be read once
  });
});
