// P7: total keystrokes are at least cursor + error count. Every advance takes one correct
// keystroke and every missed position takes at least one incorrect one. (R3, R10.3)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import { caseArb, errorCount, runStates } from '../arbitraries';

describe('P7 keystroke count', () => {
  it('totalKeystrokes >= cursor + errorCount at every point', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) =>
        runStates(target, events).every((s) => s.totalKeystrokes >= s.cursor + errorCount(s)),
      ),
    );
  });
});
