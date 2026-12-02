import { describe, expect, it } from 'vitest';
import type { KeyHistory, KeyRecord } from '../../../src/coach/keyHistory';
import { weaknessScores } from '../../../src/coach/weakness';

/** A record whose long-term mean is `mean`, or with no latency when `mean` is null. */
const rec = (attempts: number, errors: number, mean: number | null): KeyRecord => ({
  attempts,
  errors,
  latencySumMs: mean === null ? 0 : mean * attempts,
  latencySamples: mean === null ? 0 : attempts,
});

describe('weaknessScores', () => {
  it('gives no score to a key with 0 attempts', () => {
    const scores = weaknessScores({ a: rec(0, 0, null), s: rec(2, 0, null) });
    expect(Object.hasOwn(scores, 'a')).toBe(false);
    expect(Object.keys(scores)).toEqual(['s']);
  });

  it('is 0.65 × (errors + 1) / (attempts + 4) when no key has a latency', () => {
    const scores = weaknessScores({ a: rec(6, 2, null), s: rec(1, 0, null) });
    expect(scores.a).toBeCloseTo(0.65 * (3 / 10), 12);
    expect(scores.s).toBeCloseTo(0.65 * (1 / 5), 12);
  });

  it('matches a worked example with median 200 ms and MAD 100 ms', () => {
    // Means 100, 200, 300: median 200, deviations 100, 0, 100, MAD 100, scale 2 × 100.
    const history: KeyHistory = { a: rec(6, 0, 100), b: rec(6, 2, 200), c: rec(16, 4, 300) };
    const scores = weaknessScores(history);
    expect(scores.a).toBeCloseTo(0.65 * 0.1 + 0.35 * 0, 12); // faster than the median: slow 0
    expect(scores.b).toBeCloseTo(0.65 * 0.3 + 0.35 * 0, 12);
    expect(scores.c).toBeCloseTo(0.65 * 0.25 + 0.35 * 0.5, 12); // (300 − 200) / 200 = 0.5
  });

  it('caps slowness at 1', () => {
    const scores = weaknessScores({ a: rec(1, 0, 100), b: rec(1, 0, 200), c: rec(1, 0, 2000) });
    expect(scores.c).toBeCloseTo(0.65 * 0.2 + 0.35, 12);
  });

  it('leaves a stored mean above 2000 ms out of the median and gives it 0 slowness', () => {
    // Usable means 100 and 300: median 200, MAD 100. Including 3000 would move the median to 300.
    const history: KeyHistory = { a: rec(1, 0, 100), b: rec(1, 0, 300), x: rec(1, 0, 3000) };
    const scores = weaknessScores(history);
    expect(scores.b).toBeCloseTo(0.65 * 0.2 + 0.35 * 0.5, 12);
    expect(scores.x).toBeCloseTo(0.65 * 0.2, 12);
  });

  it('gives 0 slowness to a key with no latency while others have one', () => {
    const scores = weaknessScores({ a: rec(1, 0, 100), b: rec(1, 0, 300), n: rec(1, 0, null) });
    expect(scores.n).toBeCloseTo(0.65 * 0.2, 12);
  });

  it('uses 1 ms when the MAD is 0', () => {
    // Means 100, 100, 100, 101: median 100, MAD 0 → 1. slow(101) = 1 / (2 × 1) = 0.5.
    const history: KeyHistory = { a: rec(1, 0, 100), b: rec(1, 0, 100), c: rec(1, 0, 100), d: rec(1, 0, 101) };
    expect(weaknessScores(history).d).toBeCloseTo(0.65 * 0.2 + 0.35 * 0.5, 12);
  });

  it('clamps errors above attempts', () => {
    const scores = weaknessScores({ a: rec(2, 10, null) });
    expect(scores.a).toBeCloseTo(0.65 * (3 / 6), 12);
    expect(scores.a!).toBeLessThan(1);
  });

  it('skips non-finite attempts and treats bad errors as 0', () => {
    const scores = weaknessScores({ a: rec(Number.NaN, 0, null), s: rec(4, Number.NaN, null), d: rec(4, -3, null) });
    expect(Object.hasOwn(scores, 'a')).toBe(false);
    expect(scores.s).toBeCloseTo(0.65 * (1 / 8), 12);
    expect(scores.d).toBeCloseTo(0.65 * (1 / 8), 12);
  });

  it('treats toString as an ordinary key and returns an empty object for an empty history', () => {
    expect(weaknessScores({})).toEqual({});
    const scores = weaknessScores({ toString: rec(1, 0, null) });
    expect(Object.hasOwn(scores, 'toString')).toBe(true);
    expect(Object.hasOwn(weaknessScores({ a: rec(1, 0, null) }), 'toString')).toBe(false);
  });
});
