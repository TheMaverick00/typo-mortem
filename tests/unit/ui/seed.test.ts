import { describe, expect, it } from 'vitest';
import { freshSeed, MAX_SEED } from '../../../src/ui/seed';

describe('freshSeed', () => {
  it('maps the random source onto whole numbers from 0 to 2^31 - 1', () => {
    expect(MAX_SEED).toBe(2 ** 31 - 1);
    expect(freshSeed(() => 0)).toBe(0);
    expect(freshSeed(() => 0.5)).toBe(2 ** 30);
    const top = freshSeed(() => 0.9999999999);
    expect(Number.isInteger(top)).toBe(true);
    expect(top).toBeLessThanOrEqual(MAX_SEED);
  });

  it('clamps values outside [0, 1)', () => {
    expect(freshSeed(() => 1)).toBeLessThanOrEqual(MAX_SEED);
    expect(freshSeed(() => 5)).toBeLessThanOrEqual(MAX_SEED);
    expect(freshSeed(() => -1)).toBe(0);
    expect(freshSeed(() => Number.NaN)).toBe(0);
  });

  it('uses Math.random by default', () => {
    const s = freshSeed();
    expect(Number.isInteger(s)).toBe(true);
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(MAX_SEED);
  });
});
