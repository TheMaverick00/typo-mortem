// P9: the errorTimeline has floor(durationMs / 5000) + 1 buckets. (R11.2, R11.3)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import { getResult } from '../../../src/engine/result';
import { caseArb, finalState } from '../arbitraries';

describe('P9 errorTimeline length', () => {
  it('has floor(durationMs / 5000) + 1 buckets for every finished session', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const result = getResult(finalState(target, events));
        return result !== null && result.errorTimeline.length === Math.floor(result.durationMs / 5000) + 1;
      }),
    );
  });
});
