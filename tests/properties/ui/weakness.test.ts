import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { weaknessLabel, weaknessLevel } from '../../../src/ui/weakness';

describe('weakness (property)', () => {
  it('always gives a level within 0..1 and a label within 0..100', () => {
    fc.assert(
      fc.property(fc.string(), fc.oneof(fc.double(), fc.constant(undefined)), (id, value) => {
        const map = value === undefined ? {} : { [id]: value };
        const level = weaknessLevel(map, id);
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
        const label = Number(weaknessLabel(level));
        expect(Number.isInteger(label) && label >= 0 && label <= 100).toBe(true);
      }),
    );
  });
});
