import { describe, expect, it } from "vitest";
import { COMMIT_FRACTION, decideRelease, poseAt, POSES } from "@/lib/deck/physics";
import {
  STACK_WINDOW,
  extendQueue,
  initialQueue,
  jumpTo,
  seededRng,
  trimQueue,
  visibleStack,
} from "@/lib/deck/queue";

const STYLES = 14;

/** Every run of `window` neighbouring entries holds different styles. */
function windowsAreUnique(queue: readonly number[], window: number): string | null {
  for (let i = 0; i + window <= queue.length; i++) {
    const slice = queue.slice(i, i + window);
    if (new Set(slice).size !== slice.length) return `repeat inside [${slice.join(", ")}] at ${i}`;
  }
  return null;
}

describe("deck queue", () => {
  it("starts with the variant's style on top and every style once", () => {
    for (let variant = 0; variant < STYLES; variant++) {
      const q = initialQueue(STYLES, variant);
      expect(q[0]).toBe(variant % STYLES);
      expect([...q].sort((a, b) => a - b)).toEqual(Array.from({ length: STYLES }, (_, i) => i));
    }
  });

  it("is the same on the server and in the browser for one variant", () => {
    expect(initialQueue(STYLES, 5)).toEqual(initialQueue(STYLES, 5));
    expect(initialQueue(STYLES, 5)).not.toEqual(initialQueue(STYLES, 6));
  });

  it("never repeats a style in a row or inside the visible stack over 400 swipes", () => {
    for (const seed of [1, 2, 3, 99, 12345]) {
      const rng = seededRng(seed);
      let queue = initialQueue(STYLES, seed % STYLES);
      let pos = 0;
      const shown: number[] = [];
      for (let swipe = 0; swipe < 400; swipe++) {
        queue = extendQueue(queue, STYLES, pos + 12, rng);
        shown.push(queue[pos] as number);
        // the five visible entries (previous, top, next three) are all different
        const stack = visibleStack(queue, pos).map((s) => s.index);
        expect(new Set(stack).size, `stack at swipe ${swipe}`).toBe(stack.length);
        pos += 1;
        const trimmed = trimQueue(queue, pos);
        queue = trimmed.queue;
        pos = trimmed.pos;
      }
      for (let i = 1; i < shown.length; i++) expect(shown[i]).not.toBe(shown[i - 1]);
      expect(windowsAreUnique(shown, STACK_WINDOW)).toBeNull();
      // an even spread: 400 swipes over 14 styles is 28.6 each; whole blocks keep every style within 2
      const counts = Array.from({ length: STYLES }, (_, k) => shown.filter((x) => x === k).length);
      expect(Math.max(...counts) - Math.min(...counts), `spread ${counts.join(",")}`).toBeLessThanOrEqual(2);
    }
  });

  it("jumping to a style keeps the stack rules", () => {
    const rng = seededRng(7);
    let queue = extendQueue(initialQueue(STYLES, 2), STYLES, 30, rng);
    for (let k = 0; k < STYLES; k++) {
      queue = jumpTo(queue, 0, k, STYLES, rng);
      expect(queue[1]).toBe(k);
      expect(windowsAreUnique(queue.slice(0, 10), STACK_WINDOW)).toBeNull();
      queue = queue.slice(1);
    }
  });

  it("still never repeats in a row when there are only a few styles", () => {
    const rng = seededRng(3);
    const q = extendQueue([0], 3, 300, rng);
    for (let i = 1; i < q.length; i++) expect(q[i]).not.toBe(q[i - 1]);
  });

  it("copes with no styles", () => {
    expect(initialQueue(0, 3)).toEqual([]);
    expect(extendQueue([], 0, 10, seededRng(1))).toEqual([]);
  });
});

describe("deck physics", () => {
  const width = 330;

  it("commits a release past 22% of the card or a flick over 0.6 px per ms", () => {
    expect(decideRelease(0.22 * width + 1, 0, width)).toEqual({ commit: true, direction: 1 });
    expect(decideRelease(-(0.22 * width + 1), 0, width)).toEqual({ commit: true, direction: -1 });
    expect(decideRelease(10, 0.61, width)).toEqual({ commit: true, direction: 1 });
    expect(decideRelease(-5, -0.7, width)).toEqual({ commit: true, direction: -1 });
    expect(decideRelease(0.22 * width - 1, 0.59, width)).toEqual({ commit: false });
    expect(COMMIT_FRACTION).toBe(0.22);
  });

  it("interpolates the stack poses and clamps at both ends", () => {
    expect(poseAt(0)).toEqual([...POSES[0]]);
    expect(poseAt(3)).toEqual([...POSES[3]]);
    expect(poseAt(-2)).toEqual([...POSES[0]]);
    expect(poseAt(9)).toEqual([...POSES[3]]);
    expect(poseAt(0.5)[1]).toBeCloseTo(6);
    expect(poseAt(1.5)[2]).toBeCloseTo((0.955 + 0.91) / 2);
  });
});
