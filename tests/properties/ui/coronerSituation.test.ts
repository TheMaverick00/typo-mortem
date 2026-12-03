import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { AUTOPSY_SITUATIONS, HOME_SITUATIONS, moodFor } from '../../../src/coach';
import { lastStageId } from '../../../src/curriculum';
import { autopsySituation, HEAVY_ERROR_ACCURACY, homeSituation } from '../../../src/ui/coronerSituation';

const stageArb = fc.integer({ min: 1, max: lastStageId() });
const resultArb = fc.record({ stageId: stageArb, kind: fc.constantFrom('lesson' as const, 'drill' as const) });

const viewArb = fc.record({
  kind: fc.constantFrom('lesson' as const, 'drill' as const),
  unlocked: fc.option(fc.constant({ id: 2 }), { nil: null }),
  report: fc.record({
    vitals: fc.record({ errorCount: fc.nat(50), accuracy: fc.double({ min: 0, max: 100, noNaN: true }) }),
    causeOfDeath: fc.option(fc.constant({ char: 'f' }), { nil: null }),
  }),
});

describe('homeSituation (property)', () => {
  it('is always a home situation, and first visit exactly when there are no cases', () => {
    fc.assert(
      fc.property(stageArb, fc.array(resultArb, { maxLength: 10 }), (unlockedStage, results) => {
        const s = homeSituation({ unlockedStage, results });
        expect(HOME_SITUATIONS).toContain(s);
        expect(s === 'home-first-visit').toBe(results.length === 0);
        expect(moodFor(s)).toBe('calm');
      }),
    );
  });
});

describe('autopsySituation (property)', () => {
  it('is always an autopsy situation, and alarmed only for a lesson with many errors', () => {
    fc.assert(
      fc.property(viewArb, (v) => {
        const s = autopsySituation(v);
        expect(AUTOPSY_SITUATIONS).toContain(s);
        expect(s === 'autopsy-drill-done').toBe(v.kind === 'drill');
        const heavy =
          v.kind === 'lesson' &&
          v.unlocked === null &&
          v.report.vitals.errorCount > 0 &&
          v.report.vitals.accuracy < HEAVY_ERROR_ACCURACY;
        expect(moodFor(s) === 'alarmed').toBe(heavy);
      }),
    );
  });
});
