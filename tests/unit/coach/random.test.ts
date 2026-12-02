import { describe, expect, it } from 'vitest';
import { createRng, pick, randomInt, shuffle } from '../../../src/coach/random';

const take = (seed: number, n: number) => {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => rng());
};

describe('createRng', () => {
  it('gives the same sequence for the same seed', () => {
    expect(take(42, 20)).toEqual(take(42, 20));
  });

  it('gives different sequences for different seeds', () => {
    const seqs = [0, 1, 2, 42, 123456].map((s) => take(s, 5).join(','));
    expect(new Set(seqs).size).toBe(seqs.length);
  });

  it('returns values in [0, 1)', () => {
    for (const x of take(7, 10_000)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('treats a non-finite seed as 0', () => {
    expect(take(Number.NaN, 5)).toEqual(take(0, 5));
    expect(take(Infinity, 5)).toEqual(take(0, 5));
  });

  it('reads the seed as an unsigned 32-bit integer', () => {
    expect(take(2 ** 32 + 5, 5)).toEqual(take(5, 5));
    expect(take(-1, 5)).toEqual(take(2 ** 32 - 1, 5));
  });
});

describe('randomInt', () => {
  it('stays within its inclusive bounds and reaches both ends', () => {
    const rng = createRng(3);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const n = randomInt(rng, -2, 2);
      expect(n).toBeGreaterThanOrEqual(-2);
      expect(n).toBeLessThanOrEqual(2);
      seen.add(n);
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2]);
  });

  it('returns min when min equals max', () => {
    expect(randomInt(createRng(1), 4, 4)).toBe(4);
  });

  it('throws for an invalid range', () => {
    expect(() => randomInt(createRng(1), 5, 4)).toThrow(RangeError);
    expect(() => randomInt(createRng(1), 0.5, 4)).toThrow(RangeError);
  });
});

describe('pick', () => {
  it('returns an item from the list', () => {
    const items = ['a', 's', 'd'];
    expect(items).toContain(pick(createRng(9), items));
  });

  it('throws for an empty list', () => {
    expect(() => pick(createRng(9), [])).toThrow(RangeError);
  });
});

describe('shuffle', () => {
  it('returns a permutation and leaves the input unchanged', () => {
    const input = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
    const out = shuffle(createRng(11), input);
    expect([...out].sort((a, b) => a - b)).toEqual([...input]);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(out).not.toBe(input);
  });

  it('is deterministic for a seed', () => {
    expect(shuffle(createRng(5), [1, 2, 3, 4, 5])).toEqual(shuffle(createRng(5), [1, 2, 3, 4, 5]));
  });

  it('handles empty and single-item lists', () => {
    expect(shuffle(createRng(1), [])).toEqual([]);
    expect(shuffle(createRng(1), ['x'])).toEqual(['x']);
  });
});
