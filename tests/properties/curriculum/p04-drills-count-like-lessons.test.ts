import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { ResultKind } from '../../../src/curriculum/results';
import { nextUnlockedStage } from '../../../src/curriculum/unlock';
import { savedResultsArb, unlockedStageArb } from './arbitraries';

describe('P4: drill results count toward unlocking exactly like lessons', () => {
  it('changing the kind of any results never changes the unlocked stage', () => {
    fc.assert(
      fc.property(
        unlockedStageArb,
        savedResultsArb,
        fc.array(fc.constantFrom<ResultKind>('lesson', 'drill'), { minLength: 30, maxLength: 30 }),
        (start, results, kinds) => {
          const relabelled = results.map((r, i) => ({ ...r, kind: kinds[i]! }));
          expect(nextUnlockedStage(start, relabelled)).toBe(nextUnlockedStage(start, results));
        },
      ),
    );
  });
});
