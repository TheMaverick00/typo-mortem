import { describe, expect, it } from 'vitest';
import { WORDS } from '../../../src/coach/words';

const fitting = (keys: string) => WORDS.filter((w) => [...w].every((c) => keys.includes(c)));

describe('WORDS', () => {
  it('has about 600 words (550 to 650)', () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(550);
    expect(WORDS.length).toBeLessThanOrEqual(650);
  });

  it('has only lowercase a to z words of 3 to 8 letters', () => {
    expect(WORDS.filter((w) => !/^[a-z]{3,8}$/.test(w))).toEqual([]);
  });

  it('has no duplicates', () => {
    expect(new Set(WORDS).size).toBe(WORDS.length);
  });

  it('is sorted alphabetically', () => {
    expect([...WORDS].sort()).toEqual([...WORDS]);
  });

  it('has at least 20 words for a mid-course key set, so word mode is reachable', () => {
    expect(fitting('asdfjkleiru').length).toBeGreaterThanOrEqual(20);
  });

  it('has fewer than 20 words for the home row alone, so pseudo-word mode is used there', () => {
    expect(fitting('asdfjkl').length).toBeLessThan(20);
  });
});
