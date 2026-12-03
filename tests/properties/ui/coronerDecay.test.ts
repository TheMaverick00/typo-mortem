import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { decayStage } from '../../../src/ui/coronerDecay';

describe('Coroner decay (property)', () => {
  it('only decays further as accuracy falls, through stages 0 to 3', () => {
    const acc = fc.double({ min: 0, max: 100, noNaN: true });
    fc.assert(
      fc.property(acc, acc, (a, b) => {
        const [low, high] = a <= b ? [a, b] : [b, a];
        expect(decayStage(low, true)).toBeGreaterThanOrEqual(decayStage(high, true));
        expect([0, 1, 2, 3]).toContain(decayStage(low, true));
        expect(decayStage(low, false)).toBe(0);
      }),
    );
  });
});