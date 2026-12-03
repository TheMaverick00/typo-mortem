import { describe, expect, it } from 'vitest';
import { toSavedResult } from '../../../src/curriculum/results';
import type { Result } from '../../../src/engine';

const result: Result = Object.freeze({
  durationMs: 61_000,
  wpm: 12.5,
  accuracy: 96.2,
  totalKeystrokes: 130,
  errorCount: 5,
  keyStats: Object.freeze([
    Object.freeze({ char: 'a', attempts: 10, errors: 1, meanLatencyMs: 210 }),
    Object.freeze({ char: ';', attempts: 3, errors: 2, meanLatencyMs: null }),
  ]),
  errorTimeline: Object.freeze([1, 0, 4]),
});

describe('toSavedResult', () => {
  const saved = toSavedResult(result, { stageId: 1, kind: 'lesson', finishedAt: 1_700_000_000_000 });

  it('copies the listed engine fields and adds the meta fields', () => {
    expect(saved).toEqual({
      stageId: 1,
      kind: 'lesson',
      finishedAt: 1_700_000_000_000,
      wpm: 12.5,
      accuracy: 96.2,
      errorCount: 5,
      durationMs: 61_000,
      keyStats: [
        { char: 'a', attempts: 10, errors: 1, meanLatencyMs: 210 },
        { char: ';', attempts: 3, errors: 2, meanLatencyMs: null },
      ],
      errorTimeline: [1, 0, 4],
    });
  });

  it('drops totalKeystrokes', () => {
    expect(Object.hasOwn(saved, 'totalKeystrokes')).toBe(false);
  });

  it('copies arrays and stats instead of sharing them, and leaves a frozen input unchanged', () => {
    expect(saved.keyStats).not.toBe(result.keyStats);
    expect(saved.keyStats[0]).not.toBe(result.keyStats[0]);
    expect(saved.errorTimeline).not.toBe(result.errorTimeline);
    expect(result.errorTimeline).toEqual([1, 0, 4]);
  });

  it('keeps the kind', () => {
    expect(toSavedResult(result, { stageId: 2, kind: 'drill', finishedAt: 0 }).kind).toBe('drill');
  });
});
