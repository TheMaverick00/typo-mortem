// P15: a snapshot taken at the session end timestamp equals the final result. (R12.6)
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { getResult } from '../../../src/engine/result';
import { getSnapshot } from '../../../src/engine/snapshot';
import { caseArb, finalState } from '../arbitraries';

describe('P15 snapshot at the end equals the result', () => {
  it('gives activeMs, wpm and accuracy equal to the result’s durationMs, wpm and accuracy', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const ended = finalState(target, events);
        const endTimestamp = events.at(-1)?.timestamp ?? 0;
        const result = getResult(ended);
        if (result === null) throw new Error('expected a finished session');
        const snap = getSnapshot(ended, endTimestamp);
        expect(snap.activeMs).toBe(result.durationMs);
        expect(snap.wpm).toBe(result.wpm);
        expect(snap.accuracy).toBe(result.accuracy);
        expect(snap.errorCount).toBe(result.errorCount);
        expect(snap.totalKeystrokes).toBe(result.totalKeystrokes);
        expect(snap.cursor).toBe(target.length);
        expect(snap.attempted).toBe(target.length);
      }),
    );
  });
});
