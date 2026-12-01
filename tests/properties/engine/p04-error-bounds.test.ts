// P4: missed positions never exceed target characters, and errors never exceed total
// keystrokes. Checked on every state of every generated session. (R3.1, R3.2, R10.3)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import { caseArb, errorCount, runStates } from '../arbitraries';

describe('P4 error bounds', () => {
  it('errorCount <= target length and errorCount <= totalKeystrokes at every point', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) =>
        runStates(target, events).every((s) => {
          const errors = errorCount(s);
          return errors <= target.length && errors <= s.totalKeystrokes;
        }),
      ),
    );
  });
});
