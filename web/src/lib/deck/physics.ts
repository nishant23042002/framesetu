/**
 * Hero deck motion rules, ported from the approved preview (Main.dc.html, Version 7 and 8).
 * Pure functions so the numbers can be tested.
 */

/**
 * Pose of a card by its place in the stack. Each row: [x as % of card width, y px, scale, rotation deg,
 * opacity, dim 0..1]. Place 0 is the top card; 1 and 2 are fanned (left, then right) and lower;
 * 3 is waiting out of sight.
 */
export const POSES: Record<0 | 1 | 2 | 3, readonly [number, number, number, number, number, number]> = {
  0: [0, 0, 1, 0, 1, 0],
  1: [-3.4, 12, 0.955, -3.8, 1, 0.16],
  2: [3.6, 24, 0.91, 4.4, 1, 0.34],
  3: [0, 34, 0.87, 0, 0, 0.5],
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Pose between stack places, for a place such as 1.4 while the top card is being dragged away. */
export function poseAt(place: number): number[] {
  const re = Math.max(0, Math.min(3, place));
  const lo = Math.floor(re) as 0 | 1 | 2 | 3;
  const hi = Math.min(3, lo + 1) as 0 | 1 | 2 | 3;
  const t = re - lo;
  return POSES[lo].map((v, i) => lerp(v, POSES[hi][i] as number, t));
}

/** A release past 22% of the card width, or a flick faster than 0.6 px per ms, commits the move. */
export const COMMIT_FRACTION = 0.22;
export const COMMIT_VELOCITY = 0.6;

export type Release = { commit: false } | { commit: true; direction: -1 | 1 };

export function decideRelease(dx: number, vx: number, cardWidth: number): Release {
  if (Math.abs(dx) > COMMIT_FRACTION * cardWidth || Math.abs(vx) > COMMIT_VELOCITY) {
    const direction = (Math.abs(dx) >= 12 ? dx : vx) < 0 ? -1 : 1;
    return { commit: true, direction };
  }
  return { commit: false };
}

/** How far a drag has progressed, 0 to 1 (full at 80% of the card width). */
export function dragProgress(dx: number, cardWidth: number): number {
  return Math.min(1, Math.abs(dx) / (cardWidth * 0.8));
}
