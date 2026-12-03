import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { creepLevel, LIGHT_MIN_OPACITY, LIGHT_MIN_WIDTH, lightOut } from '../../../src/ui/creepLevel';

describe('lightOut (property)', () => {
  it('only ever dims and narrows as errors grow, never below its floor', () => {
    fc.assert(
      fc.property(fc.nat(30), fc.nat(30), (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        const before = lightOut(creepLevel('nightmare', lo));
        const after = lightOut(creepLevel('nightmare', hi));
        expect(after.opacity).toBeLessThanOrEqual(before.opacity);
        expect(after.width).toBeLessThanOrEqual(before.width);
        expect(after.opacity).toBeGreaterThanOrEqual(LIGHT_MIN_OPACITY - 1e-9);
        expect(after.width).toBeGreaterThanOrEqual(LIGHT_MIN_WIDTH - 1e-9);
        expect(lightOut(creepLevel('haunted', hi))).toEqual({ opacity: 1, width: 1 });
      }),
    );
  });
});

describe('creepLevel (property)', () => {
  it('stays in 0..1, never falls as errors grow, and is 0 in Haunted mode', () => {
    fc.assert(
      fc.property(fc.nat(100), fc.nat(100), (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        const l = creepLevel('nightmare', lo);
        const h = creepLevel('nightmare', hi);
        expect(l).toBeGreaterThanOrEqual(0);
        expect(h).toBeLessThanOrEqual(1);
        expect(h).toBeGreaterThanOrEqual(l);
        expect(creepLevel('haunted', hi)).toBe(0);
      }),
    );
  });
});
