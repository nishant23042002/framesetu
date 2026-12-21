/**
 * The hero deck's shuffled queue. Pure functions, no React, so they can be tested alone.
 *
 * Rules (prompt section 6, "Hero"; BLUEPRINT-TECHNICAL 8.4):
 *   - the same style never appears twice in a row;
 *   - the same style never appears twice inside the visible stack. The stack holds the card that was
 *     just dismissed, the top card, and the next three, so five neighbouring entries are all different;
 *   - every style comes up equally often (the queue is made of shuffled blocks, each holding every style once);
 *   - the first cards of a page are the same on the server and in the browser (so the page hydrates
 *     cleanly): they come from a seeded shuffle of the page variant. The rest is random in the browser.
 */

/** Neighbouring queue entries that must all differ: previous, top, next three. */
export const STACK_WINDOW = 5;

export type Rng = () => number;

/** Small deterministic random numbers (mulberry32). */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i] as T;
    a[i] = a[j] as T;
    a[j] = t;
  }
  return a;
}

/**
 * The queue a page starts with: `first` on top, then every other style in a shuffle that depends only
 * on `variant`. Server and browser compute the same list.
 */
export function initialQueue(count: number, variant: number): number[] {
  if (count <= 0) return [];
  const first = ((variant % count) + count) % count;
  const rest = shuffled(
    Array.from({ length: count }, (_, i) => i).filter((i) => i !== first),
    seededRng(variant * 7919 + 17),
  );
  return [first, ...rest];
}

/** True when `block` placed after `queue` keeps every STACK_WINDOW neighbours different. */
function fits(queue: readonly number[], block: readonly number[], window: number): boolean {
  const tail = queue.slice(-(window - 1));
  const combined = [...tail, ...block.slice(0, window - 1)];
  for (let i = tail.length; i < combined.length; i++) {
    for (let back = 1; back < window && i - back >= 0; back++) {
      if (combined[i - back] === combined[i]) return false;
    }
  }
  return true;
}

/**
 * Adds shuffled blocks until the queue reaches `length` entries. With fewer than STACK_WINDOW styles
 * the no-repeat window cannot hold, so then only "not twice in a row" is promised.
 */
export function extendQueue(queue: readonly number[], count: number, length: number, rng: Rng): number[] {
  const out = queue.slice();
  if (count <= 0) return out;
  const ids = Array.from({ length: count }, (_, i) => i);
  const window = Math.min(STACK_WINDOW, count);
  while (out.length < length) {
    let block = shuffled(ids, rng);
    for (let tries = 0; tries < 60 && !fits(out, block, window); tries++) block = shuffled(ids, rng);
    if (!fits(out, block, window)) block = repair(out, block, window);
    out.push(...block);
  }
  return out;
}

/** Last resort: move conflicting entries of a block later until its start fits. */
function repair(queue: readonly number[], block: number[], window: number): number[] {
  const b = block.slice();
  for (let guard = 0; guard < 200 && !fits(queue, b, window); guard++) {
    const head = b.shift() as number;
    b.push(head);
  }
  return b;
}

/** Keeps the queue short: drops entries far behind `pos`. Returns the new queue and position. */
export function trimQueue(
  queue: readonly number[],
  pos: number,
  keepBehind = 10,
): { queue: number[]; pos: number } {
  if (pos <= keepBehind * 3) return { queue: queue.slice(), pos };
  return { queue: queue.slice(pos - keepBehind), pos: keepBehind };
}

/**
 * Jumps to a chosen style: it becomes the next top card and the entries after it are re-ordered so the
 * stack rules still hold. Returns the new queue (position moves forward by one).
 */
export function jumpTo(
  queue: readonly number[],
  pos: number,
  target: number,
  count: number,
  rng: Rng,
): number[] {
  const kept = queue.slice(0, pos + 1);
  if (kept[pos] === target) return queue.slice();
  const rest = queue.slice(pos + 1).filter((x) => x !== target);
  const out = [...kept, target];
  // Re-use the old order where it still fits, then refill.
  for (const x of rest) {
    const recent = out.slice(-(Math.min(STACK_WINDOW, count) - 1));
    if (!recent.includes(x)) out.push(x);
  }
  return extendQueue(out, count, pos + 1 + STACK_WINDOW + 2, rng);
}

/** The five visible entries around a position, with their role. Entries before the start are absent. */
export function visibleStack(
  queue: readonly number[],
  pos: number,
): { index: number; rel: -1 | 0 | 1 | 2 | 3 }[] {
  const out: { index: number; rel: -1 | 0 | 1 | 2 | 3 }[] = [];
  for (const rel of [-1, 0, 1, 2, 3] as const) {
    const index = queue[pos + rel];
    if (index !== undefined) out.push({ index, rel });
  }
  return out;
}
