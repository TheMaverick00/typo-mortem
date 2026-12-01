// P11: a finished session has length − 1 latency samples, and mean latency is null exactly
// when a character has none. (R8.2, R10.2)
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { getResult } from '../../../src/engine/result';
import { caseArb, finalState } from '../arbitraries';

describe('P11 latency samples', () => {
  it('has a sample at every position except the first', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const s = finalState(target, events);
        expect(s.latencyMs[0]).toBeNull();
        expect(s.latencyMs.filter((l) => l !== null)).toHaveLength(target.length - 1);
      }),
    );
  });

  it('gives null mean latency exactly to the characters with no samples', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const s = finalState(target, events);
        const result = getResult(s);
        if (result === null) throw new Error('expected a finished session');
        for (const stat of result.keyStats) {
          const samples = [...target].filter((ch, i) => ch === stat.char && s.latencyMs[i] !== null).length;
          expect(stat.meanLatencyMs === null, `char ${JSON.stringify(stat.char)}`).toBe(samples === 0);
        }
      }),
    );
  });
});
