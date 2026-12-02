import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { meanLatency } from '../../../src/coach/keyHistory';
import { historyOf, resultListArb } from './arbitraries';

describe('P7: merging results in any order gives the same counts', () => {
  it('attempts and errors match exactly, and mean latency matches closely', () => {
    fc.assert(
      fc.property(
        resultListArb.chain((results) => fc.tuple(fc.constant(results), fc.shuffledSubarray(results, { minLength: results.length }))),
        ([results, shuffled]) => {
          const a = historyOf(results);
          const b = historyOf(shuffled);
          expect(Object.keys(b).sort()).toEqual(Object.keys(a).sort());
          for (const [char, rec] of Object.entries(a)) {
            const other = b[char]!;
            expect(other.attempts).toBe(rec.attempts);
            expect(other.errors).toBe(rec.errors);
            expect(other.latencySamples).toBe(rec.latencySamples);
            const ma = meanLatency(rec);
            const mb = meanLatency(other);
            if (ma === null) expect(mb).toBeNull();
            else expect(mb).toBeCloseTo(ma, 6);
          }
        },
      ),
    );
  });
});
