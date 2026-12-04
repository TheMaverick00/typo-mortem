import { describe, expect, it } from 'vitest';
import { defaultProgress, recordResult, resetProgress, type Progress } from '../../../src/curriculum/progress';
import type { ResultKind } from '../../../src/curriculum/results';
import type { Result } from '../../../src/engine';

const result = (accuracy: number, wpm: number): Result => ({
  durationMs: 30_000,
  wpm,
  accuracy,
  totalKeystrokes: 50,
  errorCount: 1,
  keyStats: [
    { char: 'f', attempts: 4, errors: 1, meanLatencyMs: 200 },
    { char: 'j', attempts: 2, errors: 0, meanLatencyMs: null },
  ],
  errorTimeline: [1],
});

const PASS = result(95, 8);
const FAIL = result(80, 8);
const meta = (kind: ResultKind, stageId = 1, finishedAt = 1000) => ({ stageId, kind, finishedAt });

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

describe('defaultProgress', () => {
  it('matches the agreed defaults', () => {
    expect(defaultProgress()).toEqual({
      schemaVersion: 1,
      unlockedStage: 1,
      results: [],
      keyHistory: {},
      settings: { sound: true, mode: 'haunted', firstRunAnswered: false },
    });
  });

  it('returns a new object each call', () => {
    const a = defaultProgress();
    const b = defaultProgress();
    expect(a).not.toBe(b);
    expect(a.settings).not.toBe(b.settings);
    expect(a.results).not.toBe(b.results);
  });
});

describe('recordResult', () => {
  it('appends a saved result and merges key stats for a lesson', () => {
    const next = recordResult(defaultProgress(), PASS, meta('lesson', 1, 1234));
    expect(next.results).toHaveLength(1);
    expect(next.results[0]).toMatchObject({ stageId: 1, kind: 'lesson', finishedAt: 1234, accuracy: 95, wpm: 8 });
    expect(next.keyHistory.f).toEqual({ attempts: 4, errors: 1, latencySumMs: 800, latencySamples: 4 });
    expect(next.keyHistory.j).toEqual({ attempts: 2, errors: 0, latencySumMs: 0, latencySamples: 0 });
  });

  it('merges key stats for a drill too', () => {
    const next = recordResult(defaultProgress(), PASS, meta('drill'));
    expect(next.results[0]!.kind).toBe('drill');
    expect(next.keyHistory.f?.attempts).toBe(4);
  });

  it('drops the oldest result beyond 200', () => {
    let p = defaultProgress();
    for (let i = 0; i < 201; i++) p = recordResult(p, FAIL, meta('drill', 1, i));
    expect(p.results).toHaveLength(200);
    expect(p.results[0]!.finishedAt).toBe(1);
    expect(p.results.at(-1)!.finishedAt).toBe(200);
    expect(p.keyHistory.f?.attempts).toBe(201 * 4);
  });

  it('unlocks the next stage on the second passing lesson', () => {
    const once = recordResult(defaultProgress(), PASS, meta('lesson'));
    expect(once.unlockedStage).toBe(1);
    expect(recordResult(once, PASS, meta('lesson')).unlockedStage).toBe(2);
  });

  it('unlocks the next stage after a passing lesson and a passing drill', () => {
    const lesson = recordResult(defaultProgress(), PASS, meta('lesson'));
    expect(recordResult(lesson, PASS, meta('drill')).unlockedStage).toBe(2);
  });

  it('keeps the settings and never mutates its input', () => {
    const before: Progress = deepFreeze({
      ...defaultProgress(),
      settings: { sound: true, mode: 'nightmare', firstRunAnswered: true },
    });
    const next = recordResult(before, PASS, meta('lesson'));
    expect(next.settings).toEqual(before.settings);
    expect(before.results).toEqual([]);
    expect(before.keyHistory).toEqual({});
  });
});

describe('resetProgress', () => {
  it('clears results, unlocks and key history, and keeps the settings', () => {
    let p: Progress = { ...defaultProgress(), settings: { sound: true, mode: 'nightmare', firstRunAnswered: true } };
    p = recordResult(recordResult(p, PASS, meta('lesson')), PASS, meta('lesson'));
    expect(p.unlockedStage).toBe(2);
    const frozen = deepFreeze(p);
    const reset = resetProgress(frozen);
    expect(reset).toEqual({ ...defaultProgress(), settings: { sound: true, mode: 'nightmare', firstRunAnswered: true } });
    expect(reset.settings).not.toBe(frozen.settings);
    expect(frozen.results).toHaveLength(2);
  });

  it('equals default progress when the settings are the defaults', () => {
    expect(resetProgress(defaultProgress())).toEqual(defaultProgress());
  });
});
