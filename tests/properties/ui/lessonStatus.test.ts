import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { INITIAL_LESSON, lessonReducer } from '../../../src/ui/lessonReducer';
import { isWaiting } from '../../../src/ui/lessonStatus';
import { caseArb } from '../arbitraries';

describe('isWaiting (property)', () => {
  it('is true exactly when the lesson is active and the window is blurred, at every step', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        let state = lessonReducer(INITIAL_LESSON, { type: 'start', target });
        for (const event of events) {
          state = lessonReducer(state, { type: 'event', event });
          const expected = state.phase === 'active' && state.session.blurred;
          expect(isWaiting(state)).toBe(expected);
        }
        // Every generated case ends, and an ended lesson never waits.
        expect(isWaiting(state)).toBe(false);
      }),
      { numRuns: 50 },
    );
  });
});
