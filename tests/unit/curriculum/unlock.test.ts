import { describe, expect, it } from 'vitest';
import type { ResultKind, SavedResult } from '../../../src/curriculum/results';
import { getStage } from '../../../src/curriculum/stages';
import { meetsThresholds, nextUnlockedStage } from '../../../src/curriculum/unlock';

const saved = (stageId: number, accuracy: number, wpm: number, kind: ResultKind = 'lesson'): SavedResult => ({
  stageId,
  kind,
  finishedAt: 0,
  wpm,
  accuracy,
  errorCount: 0,
  durationMs: 60_000,
  keyStats: [],
  errorTimeline: [0],
});

/** A result that meets the stage's thresholds exactly. */
const pass = (stageId: number, kind: ResultKind = 'lesson') =>
  saved(stageId, getStage(stageId)!.minAccuracy, getStage(stageId)!.minWpm, kind);
/** A result just below the stage's accuracy threshold. */
const fail = (stageId: number, kind: ResultKind = 'lesson') =>
  saved(stageId, getStage(stageId)!.minAccuracy - 0.1, getStage(stageId)!.minWpm + 20, kind);

describe('meetsThresholds', () => {
  const stage1 = getStage(1)!;

  it('meets at exactly 95% accuracy and the minimum WPM', () => {
    expect(meetsThresholds(stage1, { accuracy: 95, wpm: 8 })).toBe(true);
    expect(meetsThresholds(stage1, { accuracy: 100, wpm: 60 })).toBe(true);
  });

  it('fails just below either threshold', () => {
    expect(meetsThresholds(stage1, { accuracy: 94.9, wpm: 50 })).toBe(false);
    expect(meetsThresholds(stage1, { accuracy: 100, wpm: 7.9 })).toBe(false);
  });

  it('fails for NaN', () => {
    expect(meetsThresholds(stage1, { accuracy: Number.NaN, wpm: 50 })).toBe(false);
    expect(meetsThresholds(stage1, { accuracy: 100, wpm: Number.NaN })).toBe(false);
  });
});

describe('nextUnlockedStage', () => {
  it('unlocks stage 2 after two passing stage 1 lessons, but not after one', () => {
    expect(nextUnlockedStage(1, [pass(1)])).toBe(1);
    expect(nextUnlockedStage(1, [pass(1), pass(1)])).toBe(2);
  });

  it('is blocked by a failing lesson among the last two', () => {
    expect(nextUnlockedStage(1, [pass(1), fail(1), pass(1)])).toBe(1);
    expect(nextUnlockedStage(1, [pass(1), pass(1), fail(1)])).toBe(1);
  });

  it('ignores a failure older than the last two lessons', () => {
    expect(nextUnlockedStage(1, [fail(1), pass(1), pass(1)])).toBe(2);
  });

  it('counts drills like lessons', () => {
    expect(nextUnlockedStage(1, [pass(1), pass(1, 'drill')])).toBe(2);
    expect(nextUnlockedStage(1, [pass(1, 'drill'), pass(1, 'drill')])).toBe(2);
    expect(nextUnlockedStage(1, [pass(1, 'drill')])).toBe(1);
  });
  it('is blocked by a failing drill among the last two', () => {
    expect(nextUnlockedStage(1, [pass(1), fail(1, 'drill'), pass(1)])).toBe(1);
    expect(nextUnlockedStage(1, [pass(1), pass(1), fail(1, 'drill')])).toBe(1);
  });

  it('does not count lessons from other stages', () => {
    expect(nextUnlockedStage(1, [pass(1), pass(2)])).toBe(1);
    expect(nextUnlockedStage(1, [pass(1), pass(2), pass(1)])).toBe(2);
  });

  it('does not unlock stage 3 from stage 2 lessons while stage 2 is locked', () => {
    expect(nextUnlockedStage(1, [pass(2), pass(2)])).toBe(1);
  });

  it('unlocks stage 2 and then stage 3 in one call', () => {
    expect(nextUnlockedStage(1, [pass(2), pass(2), pass(1), pass(1)])).toBe(3);
  });

  it('never lowers the stage and never passes the last stage', () => {
    expect(nextUnlockedStage(3, [])).toBe(3);
    expect(nextUnlockedStage(2, [fail(1), fail(1)])).toBe(2);
    expect(nextUnlockedStage(3, [pass(3), pass(3)])).toBe(3);
  });

  it.each([
    [0, 1],
    [-4, 1],
    [2.7, 2],
    [99, 3],
    [Number.NaN, 1],
    [Infinity, 1],
    [-Infinity, 1],
  ])('clamps a start stage of %s to %s', (start, expected) => {
    expect(nextUnlockedStage(start, [])).toBe(expected);
  });

  it('does not change its input', () => {
    const results = Object.freeze([pass(1), pass(1)]);
    nextUnlockedStage(1, results);
    expect(results).toHaveLength(2);
  });
});
