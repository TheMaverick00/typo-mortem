// P13: recorded latencies are never negative, including with decreasing timestamps. (R8.1, R8.4)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import type { Session } from '../../../src/engine/types';
import { caseArb, runStates, timestampArb } from '../arbitraries';

const latenciesNonNegative = (states: readonly Session[]): boolean =>
  states.every((s) => s.latencyMs.every((l) => l === null || l >= 0));

describe('P13 latency samples are never negative', () => {
  it('holds at every point, with a share of decreasing timestamp steps', () => {
    fc.assert(
      fc.property(caseArb({ allowDecreasing: true }), ({ target, events }) =>
        latenciesNonNegative(runStates(target, events)),
      ),
    );
  });

  it('holds at every point when every timestamp is random', () => {
    fc.assert(
      fc.property(
        caseArb().chain(({ target, events }) =>
          fc
            .array(timestampArb, { minLength: events.length, maxLength: events.length })
            .map((times) => ({ target, events: events.map((e, i) => ({ ...e, timestamp: times[i] ?? 0 })) })),
        ),
        ({ target, events }) => latenciesNonNegative(runStates(target, events)),
      ),
    );
  });
});
