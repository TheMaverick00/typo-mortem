// P5: the cursor never decreases and never exceeds the target length. (R2.1, R3.1)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import { caseArb, runStates } from '../arbitraries';

describe('P5 cursor bounds', () => {
  it('the cursor stays within [0, target length] and never decreases between consecutive states', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const states = runStates(target, events);
        return states.every((s, i) => {
          const previous = i === 0 ? 0 : (states[i - 1]?.cursor ?? 0);
          return s.cursor >= 0 && s.cursor <= target.length && s.cursor >= previous;
        });
      }),
    );
  });

  it('the cursor moves by at most one per event', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const states = runStates(target, events);
        return states.every((s, i) => i === 0 || s.cursor - (states[i - 1]?.cursor ?? 0) <= 1);
      }),
    );
  });
});
