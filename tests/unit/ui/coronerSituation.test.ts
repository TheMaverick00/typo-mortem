import { describe, expect, it } from 'vitest';
import { lastStageId } from '../../../src/curriculum';
import { autopsySituation, HEAVY_ERROR_ACCURACY, homeSituation } from '../../../src/ui/coronerSituation';

const lesson = (stageId: number) => ({ stageId, kind: 'lesson' as const });
const drill = (stageId: number) => ({ stageId, kind: 'drill' as const });

describe('homeSituation', () => {
  it('is first visit with no cases yet', () => {
    expect(homeSituation({ unlockedStage: 1, results: [] })).toBe('home-first-visit');
  });

  it('is new stage when the newest unlocked stage has no lesson yet', () => {
    expect(homeSituation({ unlockedStage: 2, results: [lesson(1)] })).toBe('home-new-stage');
    expect(homeSituation({ unlockedStage: 2, results: [lesson(1), drill(2)] })).toBe('home-new-stage');
    expect(homeSituation({ unlockedStage: lastStageId(), results: [lesson(1)] })).toBe('home-new-stage');
  });

  it('is all open once every stage is unlocked and the last one has been tried', () => {
    expect(homeSituation({ unlockedStage: lastStageId(), results: [lesson(lastStageId())] })).toBe('home-all-open');
  });

  it('is returning otherwise', () => {
    expect(homeSituation({ unlockedStage: 1, results: [lesson(1)] })).toBe('home-returning');
    expect(homeSituation({ unlockedStage: 2, results: [lesson(2)] })).toBe('home-returning');
  });
});

const view = (over: { kind?: 'lesson' | 'drill'; unlocked?: object | null; errorCount?: number; accuracy?: number; cause?: object | null }) => ({
  kind: over.kind ?? 'lesson',
  unlocked: over.unlocked ?? null,
  report: { vitals: { errorCount: over.errorCount ?? 0, accuracy: over.accuracy ?? 100 }, causeOfDeath: over.cause ?? null },
});

describe('autopsySituation', () => {
  it('is drill done for any drill', () => {
    expect(autopsySituation(view({ kind: 'drill', errorCount: 9, accuracy: 50 }))).toBe('autopsy-drill-done');
  });

  it('is unlocked when the case unlocked a stage', () => {
    expect(autopsySituation(view({ unlocked: { id: 2 }, errorCount: 1, accuracy: 96 }))).toBe('autopsy-unlocked');
  });

  it('is clean with no errors and no cause of death, slow key with no errors but a cause', () => {
    expect(autopsySituation(view({}))).toBe('autopsy-clean');
    expect(autopsySituation(view({ cause: { char: 'f' } }))).toBe('autopsy-slow-key');
  });

  it(`splits errors at ${HEAVY_ERROR_ACCURACY}% accuracy`, () => {
    expect(HEAVY_ERROR_ACCURACY).toBe(90);
    expect(autopsySituation(view({ errorCount: 2, accuracy: 90 }))).toBe('autopsy-light-errors');
    expect(autopsySituation(view({ errorCount: 5, accuracy: 89.9 }))).toBe('autopsy-heavy-errors');
  });
});
