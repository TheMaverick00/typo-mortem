// Seeded randomness. The coach never uses Math.random.

/** Returns values in [0, 1). */
export type Rng = () => number;

/**
 * A mulberry32 generator. The seed is read as an unsigned 32-bit integer, and a
 * non-finite seed behaves like 0. The same seed always gives the same sequence.
 */
export function createRng(seed: number): Rng {
  let state = Number.isFinite(seed) ? seed >>> 0 : 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max]. Throws a RangeError unless both are integers and min ≤ max. */
export function randomInt(rng: Rng, min: number, max: number): number {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
    throw new RangeError(`invalid range: ${min}..${max}`);
  }
  return min + Math.floor(rng() * (max - min + 1));
}

/** One item, chosen uniformly. Throws a RangeError for an empty list. */
export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) throw new RangeError('cannot pick from an empty list');
  return items[randomInt(rng, 0, items.length - 1)] as T;
}

/** A shuffled copy (Fisher-Yates). The input is never changed. */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(rng, 0, i);
    const tmp = out[i] as T;
    out[i] = out[j] as T;
    out[j] = tmp;
  }
  return out;
}
