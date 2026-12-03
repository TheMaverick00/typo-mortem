// Shared fast-check generators for the curriculum and storage property tests.
// Saved-result and progress generators are added next to their types (tasks 2.1 and 3.1),
// and the corrupt-input generator in task 4.4.
import fc from 'fast-check';
import type { Arbitrary } from 'fast-check';
import type { Mode, Progress, Settings } from '../../../src/curriculum/progress';
import type { ResultKind, SavedResult } from '../../../src/curriculum/results';
import { getStage, STAGES } from '../../../src/curriculum/stages';
import type { Result } from '../../../src/engine';
import { historyArb, keyStatArb } from '../coach/arbitraries';

/** A stage id from the course data. */
export const stageIdArb: Arbitrary<number> = fc.constantFrom(...STAGES.map((s) => s.id));

/**
 * A metric value that often sits exactly on, just above or just below `threshold`,
 * and otherwise anywhere in [min, max]. Never NaN or -0, so JSON round trips are exact.
 */
export function aroundArb(threshold: number, min: number, max: number): Arbitrary<number> {
  const inRange = (x: number) => Math.min(max, Math.max(min, x));
  return fc.oneof(
    fc.constant(threshold),
    fc.constant(inRange(threshold + 0.1)),
    fc.constant(inRange(threshold - 0.1)),
    fc.double({ min, max, noNaN: true }),
  );
}

/** An engine Result with wpm 0 to 150, accuracy 0 to 100 and whole durations and timeline counts. */
export const engineResultArb: Arbitrary<Result> = fc
  .record({
    durationMs: fc.nat({ max: 600_000 }),
    wpm: fc.double({ min: 0, max: 150, noNaN: true }),
    accuracy: fc.double({ min: 0, max: 100, noNaN: true }),
    totalKeystrokes: fc.nat({ max: 2000 }),
    keyStats: fc.uniqueArray(keyStatArb, { selector: (s) => s.char, maxLength: 12 }),
    errorTimeline: fc.array(fc.nat({ max: 50 }), { minLength: 1, maxLength: 12 }),
  })
  .map((r): Result => ({ ...r, errorCount: r.keyStats.reduce((n, s) => n + s.errors, 0) }));

export const kindArb: Arbitrary<ResultKind> = fc.constantFrom('lesson', 'drill');

/** A saved result whose accuracy and WPM often sit on, just above or just below its stage's thresholds. */
export function savedResultFor(stageId: number, kind: Arbitrary<ResultKind> = kindArb): Arbitrary<SavedResult> {
  const stage = getStage(stageId)!;
  return fc.record({
    stageId: fc.constant(stageId),
    kind,
    finishedAt: fc.nat(),
    wpm: aroundArb(stage.minWpm, 0, 150),
    accuracy: aroundArb(stage.minAccuracy, 0, 100),
    errorCount: fc.nat({ max: 500 }),
    durationMs: fc.nat({ max: 600_000 }),
    keyStats: fc.uniqueArray(keyStatArb, { selector: (s) => s.char, maxLength: 6 }),
    errorTimeline: fc.array(fc.nat({ max: 50 }), { minLength: 1, maxLength: 6 }),
  });
}

/** A saved result for any stage. */
export const savedResultArb: Arbitrary<SavedResult> = stageIdArb.chain((id) => savedResultFor(id));

/** 0 to 30 saved results across all stages, oldest first. */
export const savedResultsArb: Arbitrary<SavedResult[]> = fc.array(savedResultArb, { maxLength: 30 });

/** A start stage, including out-of-range values that nextUnlockedStage clamps. */
export const unlockedStageArb: Arbitrary<number> = fc.oneof(
  fc.integer({ min: 1, max: STAGES.length }),
  fc.integer({ min: -2, max: STAGES.length + 2 }),
);

export const settingsArb: Arbitrary<Settings> = fc.record({
  sound: fc.boolean(),
  mode: fc.constantFrom<Mode>('haunted', 'nightmare'),
  firstRunAnswered: fc.boolean(),
});

/** Valid progress: any unlocked stage, 0 to 210 saved results trimmed to the latest 200, any key history and settings. */
export const progressArb: Arbitrary<Progress> = fc.record({
  schemaVersion: fc.constant(1 as const),
  unlockedStage: fc.integer({ min: 1, max: STAGES.length }),
  results: fc
    .oneof(
      { weight: 4, arbitrary: fc.array(savedResultArb, { maxLength: 20 }) },
      { weight: 1, arbitrary: fc.array(savedResultArb, { minLength: 195, maxLength: 210 }) },
    )
    .map((rs) => rs.slice(-200)),
  keyHistory: historyArb,
  settings: settingsArb,
});
