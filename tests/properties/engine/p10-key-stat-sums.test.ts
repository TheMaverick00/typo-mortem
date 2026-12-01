// P10: per-key attempts sum to the target length, and per-key errors sum to the error count. (R10.1)
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { getResult } from '../../../src/engine/result';
import { caseArb, finalState } from '../arbitraries';

describe('P10 per-key statistic sums', () => {
  it('attempts sum to the target length and errors sum to errorCount, one entry per distinct character', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const result = getResult(finalState(target, events));
        if (result === null) throw new Error('expected a finished session');
        const stats = result.keyStats;
        expect(stats.reduce((sum, s) => sum + s.attempts, 0)).toBe(target.length);
        expect(stats.reduce((sum, s) => sum + s.errors, 0)).toBe(result.errorCount);
        expect(stats.map((s) => s.char)).toEqual([...new Set(target)]);
        for (const s of stats) expect(s.errors).toBeLessThanOrEqual(s.attempts);
      }),
    );
  });
});
