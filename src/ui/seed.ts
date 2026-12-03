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
