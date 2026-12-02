import { describe, expect, it } from 'vitest';
import { isTouchOnly, type MatchMedia } from '../../../src/ui/isTouchOnly';

const media = (matching: string[]): MatchMedia => (query) => ({ matches: matching.includes(query) });

describe('isTouchOnly', () => {
  it('is true for a coarse pointer with no fine pointer', () => {
    expect(isTouchOnly(media(['(any-pointer: coarse)']))).toBe(true);
  });

  it('is false when a fine pointer is also present', () => {
    expect(isTouchOnly(media(['(any-pointer: coarse)', '(any-pointer: fine)']))).toBe(false);
  });

  it('is false for a fine pointer only', () => {
    expect(isTouchOnly(media(['(any-pointer: fine)']))).toBe(false);
  });

  it('is false with no pointer at all', () => {
    expect(isTouchOnly(media([]))).toBe(false);
  });

  it('is false without matchMedia', () => {
    expect(isTouchOnly(undefined)).toBe(false);
  });
});
