import { describe, expect, it } from 'vitest';
import { weaknessLabel, weaknessLevel } from '../../../src/ui/weakness';

describe('weaknessLevel', () => {
  it('returns the value when it is within 0..1', () => {
    expect(weaknessLevel({ a: 0.4 }, 'a')).toBe(0.4);
  });

  it('clamps values outside 0..1', () => {
    expect(weaknessLevel({ a: -2, s: 7 }, 'a')).toBe(0);
    expect(weaknessLevel({ a: -2, s: 7 }, 's')).toBe(1);
  });

  it('gives 0 for a missing key or a non-finite value', () => {
    expect(weaknessLevel({}, 'a')).toBe(0);
    expect(weaknessLevel({ a: Number.NaN, s: Infinity }, 'a')).toBe(0);
    expect(weaknessLevel({ s: Infinity }, 's')).toBe(0);
  });

  it('ignores inherited properties', () => {
    expect(weaknessLevel({}, 'toString')).toBe(0);
  });
});

describe('weaknessLabel', () => {
  it('shows a whole percentage', () => {
    expect(weaknessLabel(0)).toBe('0');
    expect(weaknessLabel(0.426)).toBe('43');
    expect(weaknessLabel(1)).toBe('100');
  });
});
