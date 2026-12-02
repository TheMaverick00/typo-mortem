import { describe, expect, it } from 'vitest';
import { pseudoWord } from '../../../src/coach/pseudoWords';
import { createRng } from '../../../src/coach/random';

const HOME = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];

describe('pseudoWord', () => {
  it('has exactly the requested length', () => {
    const rng = createRng(1);
    for (const n of [1, 2, 3, 5, 8]) expect(pseudoWord(rng, HOME, n)).toHaveLength(n);
  });

  it('uses only the given characters', () => {
    const rng = createRng(2);
    for (let i = 0; i < 200; i++) {
      for (const c of pseudoWord(rng, ['f', 'j'], 5)) expect(['f', 'j']).toContain(c);
    }
  });

  it('always contains mustInclude', () => {
    const rng = createRng(3);
    for (let i = 0; i < 200; i++) {
      const word = pseudoWord(rng, ['a', 's'], 4, ';');
      expect(word).toHaveLength(4);
      expect(word).toContain(';');
    }
    expect(pseudoWord(rng, ['a'], 1, 'k')).toBe('k');
  });

  it('gives the same word for the same seed', () => {
    expect(pseudoWord(createRng(99), HOME, 5, 'k')).toBe(pseudoWord(createRng(99), HOME, 5, 'k'));
  });

  it('throws for an invalid length or no characters', () => {
    expect(() => pseudoWord(createRng(1), HOME, 0)).toThrow(RangeError);
    expect(() => pseudoWord(createRng(1), HOME, 2.5)).toThrow(RangeError);
    expect(() => pseudoWord(createRng(1), [], 3)).toThrow(RangeError);
  });
});
