import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../src/engine';
import { formatAccuracy, formatWpm } from '../../../src/ui/format';
import { INITIAL_LESSON, lessonReducer } from '../../../src/ui/lessonReducer';
import { hasStarted, liveStatValues, NOT_STARTED_MARK } from '../../../src/ui/liveStatValues';
import { caseArb } from '../arbitraries';

const snapshotArb: fc.Arbitrary<Snapshot> = fc.record({
  cursor: fc.nat(200),
  errorCount: fc.nat(200),
  totalKeystrokes: fc.nat(400),
  attempted: fc.nat(200),
  activeMs: fc.nat(600_000),
  wpm: fc.double({ min: 0, max: 300, noNaN: true }),
  accuracy: fc.double({ min: 0, max: 100, noNaN: true }),
});

describe('liveStatValues (property)', () => {
  it('is dashes before the start and the formatted snapshot after it', () => {
    fc.assert(
      fc.property(fc.boolean(), fc.option(snapshotArb, { nil: null }), (started, snap) => {
        const v = liveStatValues(started, snap);
        expect(v.started).toBe(started);
        if (!started) {
          expect([v.wpm, v.accuracy]).toEqual([NOT_STARTED_MARK, NOT_STARTED_MARK]);
        } else {
          expect(v.wpm).toBe(formatWpm(snap?.wpm ?? 0));
          expect(v.accuracy).toBe(formatAccuracy(snap?.accuracy ?? 0));
          expect(v.wpm).not.toBe(NOT_STARTED_MARK);
        }
      }),
    );
  });

  it('once started, a lesson stays started for every later event', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        let state = lessonReducer(INITIAL_LESSON, { type: 'start', target });
        let seen = false;
        for (const event of events) {
          state = lessonReducer(state, { type: 'event', event });
          if (state.phase === 'idle') throw new Error('expected a session');
          const now = hasStarted(state.session);
          if (seen) expect(now).toBe(true);
          seen = now;
        }
      }),
      { numRuns: 50 },
    );
  });
});
