import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { SavedResult } from '../../../src/curriculum/results';
import { getStage, lastStageId } from '../../../src/curriculum/stages';
import { meetsThresholds, nextUnlockedStage } from '../../../src/curriculum/unlock';
import { savedResultFor, savedResultsArb, unlockedStageArb } from './arbitraries';

const clamp = (u: number) => Math.min(lastStageId(), Math.max(1, Math.floor(u)));

/** The last two lesson results of a stage. */
const lastTwoLessons = (results: readonly SavedResult[], stageId: number) =>
  results.filter((r) => r.kind === 'lesson' && r.stageId === stageId).slice(-2);

describe('P3: a stage never unlocks when accuracy or WPM is below its threshold', () => {
  it('every newly unlocked stage follows two passing lessons of the stage before it', () => {
    fc.assert(
      fc.property(unlockedStageArb, savedResultsArb, (start, results) => {
        const before = clamp(start);
        const after = nextUnlockedStage(start, results);
        expect(after).toBeGreaterThanOrEqual(before);
        expect(after).toBeLessThanOrEqual(lastStageId());
        for (let s = before + 1; s <= after; s++) {
          const prev = getStage(s - 1)!;
          const lastTwo = lastTwoLessons(results, prev.id);
          expect(lastTwo).toHaveLength(2);
          for (const r of lastTwo) expect(meetsThresholds(prev, r)).toBe(true);
        }
      }),
    );
  });

  it('a lesson below either threshold for the unlocked stage keeps it locked at that stage', () => {
    const below = fc.integer({ min: 1, max: lastStageId() }).chain((n) => {
      const stage = getStage(n)!;
      return fc.record({
        n: fc.constant(n),
        failing: savedResultFor(n, fc.constant('lesson')).filter((r) => !meetsThresholds(stage, r)),
      });
    });
    fc.assert(
      fc.property(below, savedResultsArb, ({ n, failing }, earlier) => {
        // Whatever came before, the failing lesson is one of stage n's last two lessons.
        expect(nextUnlockedStage(n, [...earlier, failing])).toBe(n);
      }),
    );
  });
});
