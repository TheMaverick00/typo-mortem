/** The largest seed: 2^31 − 1. */
export const MAX_SEED = 2 ** 31 - 1;

/**
 * A fresh whole-number seed from 0 to MAX_SEED, for a lesson or a prescription (next drill).
 * The random source is injectable for tests. A value outside [0, 1) is clamped into it.
 */
export function freshSeed(random: () => number = Math.random): number {
  const r = random();
  const unit = Number.isFinite(r) && r > 0 ? Math.min(r, 1 - Number.EPSILON) : 0;
  return Math.min(MAX_SEED, Math.floor(unit * 2 ** 31));
}

/**
 * A whole-number seed from 0 to MAX_SEED derived from a text (FNV-1a), so a screen with no
 * stored seed can still lay out its decoration the same way every time for the same passage.
 */
export function textSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h & MAX_SEED;
}
