// P1: accuracy is always between 0 and 100, at any point in a session and at the end.
// (R7.1, R7.3, R7.4, R12.1)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import { getResult } from '../../../src/engine/result';
import { getSnapshot } from '../../../src/engine/snapshot';
import { caseArb, finalState, runStates, timestampArb } from '../arbitraries';

const inRange = (a: number): boolean => a >= 0 && a <= 100;

describe('P1 accuracy range', () => {
  it('snapshot accuracy is in [0, 100] on every state, at any timestamp', () => {
    fc.assert(
      fc.property(caseArb(), timestampArb, ({ target, events }, t) =>
        runStates(target, events).every((s) => inRange(getSnapshot(s, t).accuracy)),
      ),
    );
  });

  it('result accuracy is in [0, 100] for every finished session', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const result = getResult(finalState(target, events));
        return result !== null && inRange(result.accuracy);
      }),
    );
  });
});
