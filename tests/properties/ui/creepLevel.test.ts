import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { creepLevel } from '../../../src/ui/creepLevel';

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
