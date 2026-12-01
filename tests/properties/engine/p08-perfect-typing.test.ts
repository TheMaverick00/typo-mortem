// P8: typing the target exactly ends the session with accuracy 100 and error count 0. (R5.1, R7.3)
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { getResult } from '../../../src/engine/result';
import { finalState, perfectCaseArb } from '../arbitraries';

describe('P8 perfect typing', () => {
  it('ends with accuracy 100, errorCount 0 and one keystroke per character', () => {
    fc.assert(
      fc.property(perfectCaseArb(), ({ target, events }) => {
        const s = finalState(target, events);
        expect(s.status).toBe('ended');
        const result = getResult(s);
        expect(result?.accuracy).toBe(100);
        expect(result?.errorCount).toBe(0);
        expect(result?.totalKeystrokes).toBe(target.length);
        expect(result?.errorTimeline.every((n) => n === 0)).toBe(true);
      }),
    );
  });
});
