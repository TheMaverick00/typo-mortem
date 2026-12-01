// P14: the errorTimeline buckets always sum to the error count. (R11.1, R11.4)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import type { EngineEvent } from '../../../src/engine/types';
import { getResult } from '../../../src/engine/result';
import { caseArb, finalState, timestampArb } from '../arbitraries';

const timelineSumsToErrorCount = (target: string, events: readonly EngineEvent[]): boolean => {
  const result = getResult(finalState(target, events));
  return result !== null && result.errorTimeline.reduce((a, b) => a + b, 0) === result.errorCount;
};

describe('P14 errorTimeline sums to the error count', () => {
  it('holds for every finished session, with a share of decreasing timestamp steps', () => {
    fc.assert(fc.property(caseArb(), ({ target, events }) => timelineSumsToErrorCount(target, events)));
  });

  it('holds when every timestamp is random', () => {
    fc.assert(
      fc.property(
        caseArb().chain(({ target, events }) =>
          fc
            .array(timestampArb, { minLength: events.length, maxLength: events.length })
            .map((times) => ({ target, events: events.map((e, i) => ({ ...e, timestamp: times[i] ?? 0 })) })),
        ),
        ({ target, events }) => timelineSumsToErrorCount(target, events),
      ),
    );
  });
});
