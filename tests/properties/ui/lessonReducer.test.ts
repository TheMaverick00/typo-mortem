import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Session } from '../../../src/engine';
import { INITIAL_LESSON, lessonReducer, type LessonState } from '../../../src/ui/lessonReducer';
import { caseArb, finalState } from '../arbitraries';

const sessionOf = (s: LessonState): Session => {
  if (s.phase === 'idle') throw new Error('no session');
  return s.session;
};

describe('lessonReducer (property)', () => {
  it('ends in the same session state as applying the events directly, without mutating any state', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        let state = lessonReducer(INITIAL_LESSON, { type: 'start', target });
        for (const event of events) {
          const snapshot = structuredClone(sessionOf(state));
          const next = lessonReducer(state, { type: 'event', event });
          expect(sessionOf(state)).toEqual(snapshot);
          state = next;
        }
        expect(state.phase).toBe('ended');
        expect(sessionOf(state)).toEqual(finalState(target, events));
      }),
      { numRuns: 50 },
    );
  });
});
