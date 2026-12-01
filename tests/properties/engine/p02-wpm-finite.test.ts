// P2: WPM is finite and never negative for any duration above zero. (R7.1, R7.5, R12.2, R12.4)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import { wpm } from '../../../src/engine/metrics';
import { getResult } from '../../../src/engine/result';
import { getSnapshot } from '../../../src/engine/snapshot';
import { caseArb, correctCharsArb, finalState, positiveDurationMsArb, runStates, timestampArb } from '../arbitraries';

const finiteNonNegative = (x: number): boolean => Number.isFinite(x) && x >= 0;

describe('P2 WPM is finite and never negative', () => {
  it('wpm(chars, ms) for any duration above zero, down to the smallest double', () => {
    fc.assert(fc.property(correctCharsArb, positiveDurationMsArb, (c, ms) => finiteNonNegative(wpm(c, ms))));
  });

  it('snapshot WPM on every state, at any timestamp', () => {
    fc.assert(
      fc.property(caseArb(), timestampArb, ({ target, events }, t) =>
        runStates(target, events).every((s) => finiteNonNegative(getSnapshot(s, t).wpm)),
      ),
    );
  });

  it('result WPM for every finished session', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const result = getResult(finalState(target, events));
        return result !== null && finiteNonNegative(result.wpm);
      }),
    );
  });
});
