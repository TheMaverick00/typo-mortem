import { describe, expect, it } from 'vitest';
import { hasWeakness, toWeaknessMap, weaknessLabel, weaknessLevel } from '../../../src/ui/weakness';

describe('hasWeakness', () => {
  it('is true for any finite score, 0 included', () => {
    expect(hasWeakness({ a: 0, s: 0.5 }, 'a')).toBe(true);
    expect(hasWeakness({ a: 0, s: 0.5 }, 's')).toBe(true);
  });

  it('is false for a missing id, a non-finite value or an inherited name', () => {
    expect(hasWeakness({}, 'a')).toBe(false);
    expect(hasWeakness({ a: Number.NaN, s: Infinity }, 'a')).toBe(false);
    expect(hasWeakness({ s: Infinity }, 's')).toBe(false);
    expect(hasWeakness({}, 'toString')).toBe(false);
  });
});

describe('toWeaknessMap', () => {
  it('keys scores by keyboard key id', () => {
    expect(toWeaknessMap({ f: 0.3, ' ': 0.1, ';': 0.2 })).toEqual({ f: 0.3, ' ': 0.1, ';': 0.2 });
  });

  it('puts an upper-case character on its key and keeps the higher score', () => {
    expect(toWeaknessMap({ f: 0.2, F: 0.6 })).toEqual({ f: 0.6 });
    expect(toWeaknessMap({ F: 0.2, f: 0.6, ':': 0.9 })).toEqual({ f: 0.6, ';': 0.9 });
  });

  it('drops characters not on the layout and non-finite scores', () => {
    expect(toWeaknessMap({ 'é': 0.5, a: Number.NaN, s: 0.4 })).toEqual({ s: 0.4 });
  });

  it('treats __proto__ as an ordinary character that is not on the layout', () => {
    const scores = JSON.parse('{"__proto__": 0.5, "a": 0.1}') as Record<string, number>;
    expect(toWeaknessMap(scores)).toEqual({ a: 0.1 });
  });
});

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
