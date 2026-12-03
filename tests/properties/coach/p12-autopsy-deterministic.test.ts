import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { buildAutopsy, type TrendPoint } from '../../../src/coach/autopsy';
import { allowedKeysArb, historyArb, resultArb } from './arbitraries';

const pointArb: fc.Arbitrary<TrendPoint> = fc.record({
  kind: fc.constantFrom('lesson' as const, 'drill' as const),
  wpm: fc.double({ min: 0, max: 150, noNaN: true }),
  accuracy: fc.double({ min: 0, max: 100, noNaN: true }),
});

describe('P4: the same autopsy input gives the same report', () => {
  it('builds deep-equal reports from equal input', () => {
    fc.assert(
      fc.property(
        resultArb,
        historyArb,
        fc.array(pointArb, { maxLength: 8 }),
        allowedKeysArb,
        fc.integer(),
        (result, history, recent, allowedKeys, seed) => {
          const input = { result, history, recent, allowedKeys, seed };
          const copy = structuredClone(input);
          expect(buildAutopsy(input)).toEqual(buildAutopsy(copy));
        },
      ),
      { numRuns: 50 },
    );
  });
});
