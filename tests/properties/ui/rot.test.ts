import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { rotLevel } from '../../../src/ui/rot';

describe('rotting text (property)', () => {
  it('stays in 0..1 and never touches the cursor or what comes after it', () => {
    fc.assert(
      fc.property(fc.nat(500), fc.nat(500), (index, cursor) => {
        const r = rotLevel(index, cursor);
        expect(r).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThanOrEqual(1);
        if (index >= cursor) expect(r).toBe(0);
      }),
    );
  });

  it('only rots further as the cursor moves on', () => {
    fc.assert(
      fc.property(fc.nat(300), fc.nat(300), fc.nat(300), (index, a, b) => {
        const [early, late] = a <= b ? [a, b] : [b, a];
        expect(rotLevel(index, late)).toBeGreaterThanOrEqual(rotLevel(index, early));
      }),
    );
  });
});