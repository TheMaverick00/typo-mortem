import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { nextUnlockedStage } from '../../../src/curriculum/unlock';
import { savedResultArb, savedResultsArb, unlockedStageArb } from './arbitraries';

describe('P4: drill results never unlock a stage', () => {
  it('removing every drill gives the same unlocked stage', () => {
    fc.assert(
      fc.property(unlockedStageArb, savedResultsArb, (start, results) => {
        const lessonsOnly = results.filter((r) => r.kind === 'lesson');
        expect(nextUnlockedStage(start, results)).toBe(nextUnlockedStage(start, lessonsOnly));
      }),
    );
  });

  it('adding a drill anywhere never changes the unlocked stage', () => {
    fc.assert(
      fc.property(
        unlockedStageArb,
        savedResultsArb,
        savedResultArb.map((r) => ({ ...r, kind: 'drill' as const })),
        fc.nat(),
        (start, results, drill, at) => {
          const i = results.length === 0 ? 0 : at % (results.length + 1);
          const withDrill = [...results.slice(0, i), drill, ...results.slice(i)];
          expect(nextUnlockedStage(start, withDrill)).toBe(nextUnlockedStage(start, results));
        },
      ),
    );
  });
});
