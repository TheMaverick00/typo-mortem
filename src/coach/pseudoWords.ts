import { pick, randomInt, type Rng } from './random';

/**
 * A pseudo-word of exactly `length` characters, each picked from `chars`.
 * If `mustInclude` is given, it is placed at a random position.
 * `chars` must be non-empty and `length` a positive integer; otherwise a RangeError is thrown.
 */
export function pseudoWord(rng: Rng, chars: readonly string[], length: number, mustInclude?: string): string {
  if (!Number.isInteger(length) || length < 1) throw new RangeError(`invalid pseudo-word length: ${length}`);
  const out = Array.from({ length }, () => pick(rng, chars));
  if (mustInclude !== undefined) out[randomInt(rng, 0, length - 1)] = mustInclude;
  return out.join('');
}
