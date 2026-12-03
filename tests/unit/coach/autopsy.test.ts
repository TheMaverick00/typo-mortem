import { describe, expect, it } from 'vitest';
import {
  buildAutopsy,
  causeOfDeath,
  prescribe,
  prognosis,
  timeOfDeath,
  weakestKeys,
  type TrendPoint,
} from '../../../src/coach/autopsy';
import { generateDrill } from '../../../src/coach/drill';
import type { KeyHistory, KeyRecord } from '../../../src/coach/keyHistory';
import { pickTargets } from '../../../src/coach/targets';
import { weaknessScores } from '../../../src/coach/weakness';
import type { KeyStat, Result } from '../../../src/engine';

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

const stat = (char: string, attempts: number, errors: number, meanLatencyMs: number | null = 200): KeyStat => ({
  char,
  attempts,
  errors,
  meanLatencyMs,
});

function result(keyStats: KeyStat[], extra: Partial<Result> = {}): Result {
  return {
    durationMs: 12_000,
    wpm: 20,
    accuracy: 90,
    totalKeystrokes: 30,
    errorCount: keyStats.reduce((n, s) => n + s.errors, 0),
    keyStats,
    errorTimeline: [0, 1, 2],
    ...extra,
  };
}

const rec = (attempts: number, errors: number): KeyRecord => ({ attempts, errors, latencySumMs: 0, latencySamples: 0 });

const lesson = (wpm: number, accuracy: number): TrendPoint => ({ kind: 'lesson', wpm, accuracy });
const drill = (wpm: number, accuracy: number): TrendPoint => ({ kind: 'drill', wpm, accuracy });

describe('timeOfDeath', () => {
  it('finds the slice with the most errors', () => {
    expect(timeOfDeath([0, 3, 1], 12_000)).toEqual({ index: 1, startMs: 5000, endMs: 10_000, errors: 3 });
  });

  it('picks the earliest slice on a tie', () => {
    expect(timeOfDeath([1, 2, 2], 14_000)?.index).toBe(1);
  });

  it('returns null when there are no errors', () => {
    expect(timeOfDeath([0, 0, 0], 12_000)).toBeNull();
    expect(timeOfDeath([], 0)).toBeNull();
  });

  it('ends the last slice at the end of the case', () => {
    expect(timeOfDeath([0, 0, 4], 12_300)).toEqual({ index: 2, startMs: 10_000, endMs: 12_300, errors: 4 });
  });

  it('uses the full slice when the duration does not reach past its start', () => {
    expect(timeOfDeath([2], 0)).toEqual({ index: 0, startMs: 0, endMs: 5000, errors: 2 });
    expect(timeOfDeath([0, 2], Number.NaN)).toEqual({ index: 1, startMs: 5000, endMs: 10_000, errors: 2 });
  });

  it('counts NaN, Infinity and negative values as 0', () => {
    expect(timeOfDeath([Number.NaN, Infinity, -5], 15_000)).toBeNull();
    expect(timeOfDeath([Infinity, 1], 10_000)?.index).toBe(1);
  });
});

describe('causeOfDeath', () => {
  it('picks the key with the most misses', () => {
    expect(causeOfDeath(result([stat('a', 10, 1), stat('s', 10, 4), stat('d', 10, 2)]))).toEqual({
      char: 's',
      errors: 4,
      attempts: 10,
      meanLatencyMs: 200,
      typicalLatencyMs: 200,
    });
  });

  it('picks the slower key when misses are equal, and reports its speed against the median', () => {
    expect(causeOfDeath(result([stat('a', 10, 2, 200), stat('s', 10, 2, 600), stat('d', 10, 2, 300)]))).toEqual({
      char: 's',
      errors: 2,
      attempts: 10,
      meanLatencyMs: 600,
      typicalLatencyMs: 300,
    });
  });

  it('can pick a slow key with no misses, as in a clean but hesitant case', () => {
    const cause = causeOfDeath(result([stat('a', 10, 0, 200), stat('s', 10, 0, 210), stat(';', 6, 0, 450)]));
    expect(cause).toEqual({ char: ';', errors: 0, attempts: 6, meanLatencyMs: 450, typicalLatencyMs: 210 });
  });

  it('leaves latencies out when they are missing or above the usable cut', () => {
    const cause = causeOfDeath(result([stat('a', 10, 3, null), stat('s', 10, 0, 5000)]));
    expect(cause).toMatchObject({ char: 'a', meanLatencyMs: null, typicalLatencyMs: null });
  });

  it('never picks space while another key exists', () => {
    expect(causeOfDeath(result([stat(' ', 10, 9), stat('a', 10, 0)]))?.char).toBe('a');
  });

  it('picks space when it is the only key', () => {
    expect(causeOfDeath(result([stat(' ', 3, 1)]))).toEqual({
      char: ' ',
      errors: 1,
      attempts: 3,
      meanLatencyMs: 200,
      typicalLatencyMs: 200,
    });
  });

  it('returns null for a result with no key stats', () => {
    expect(causeOfDeath(result([]))).toBeNull();
  });

  it('does not mutate its input', () => {
    const r = deepFreeze(result([stat('a', 4, 1), stat('s', 4, 2)]));
    expect(causeOfDeath(r)?.char).toBe('s');
  });
});

describe('prognosis', () => {
  it('needs 3 lesson results', () => {
    expect(prognosis([])).toEqual({ status: 'not-enough-data', have: 0, need: 3 });
    expect(prognosis([lesson(10, 90)])).toEqual({ status: 'not-enough-data', have: 1, need: 2 });
    expect(prognosis([lesson(10, 90), lesson(11, 90)])).toEqual({ status: 'not-enough-data', have: 2, need: 1 });
  });

  it('drops drill results', () => {
    const points = [drill(5, 50), lesson(10, 90), drill(5, 50), drill(5, 50), lesson(12, 90)];
    expect(prognosis(points)).toEqual({ status: 'not-enough-data', have: 2, need: 1 });
    const lessons = [lesson(10, 90), lesson(12, 92), lesson(14, 94)];
    const mixed = [lessons[0]!, drill(3, 40), lessons[1]!, drill(1, 10), lessons[2]!, drill(2, 20)];
    expect(prognosis(mixed)).toEqual(prognosis(lessons));
  });

  it('uses only the last 5 lesson results', () => {
    const old = [lesson(50, 100), lesson(40, 100)];
    const latest = [lesson(10, 90), lesson(10, 90), lesson(10, 90), lesson(10, 90), lesson(10, 90)];
    expect(prognosis([...old, ...latest])).toEqual({
      status: 'ready',
      cases: 5,
      wpmChange: 0,
      accuracyChange: 0,
      trend: 'steady',
    });
  });

  it('reads rising WPM as improving and falling accuracy as slipping', () => {
    expect(prognosis([lesson(10, 90), lesson(12, 90), lesson(14, 90)])).toMatchObject({ trend: 'improving', wpmChange: 4 });
    expect(prognosis([lesson(10, 96), lesson(10, 93), lesson(10, 90)])).toMatchObject({
      trend: 'slipping',
      accuracyChange: -6,
    });
  });

  it('reads both together as mixed', () => {
    expect(prognosis([lesson(10, 96), lesson(12, 93), lesson(14, 90)])).toMatchObject({ trend: 'mixed' });
  });

  it('counts exactly 1 WPM and 2 points as movement, and less as steady', () => {
    expect(prognosis([lesson(10, 90), lesson(10.5, 90), lesson(11, 90)])).toMatchObject({ trend: 'improving', wpmChange: 1 });
    expect(prognosis([lesson(10, 90), lesson(10, 91), lesson(10, 92)])).toMatchObject({
      trend: 'improving',
      accuracyChange: 2,
    });
    expect(prognosis([lesson(10, 90), lesson(10, 89), lesson(10, 88)])).toMatchObject({ trend: 'slipping' });
    expect(prognosis([lesson(10, 90), lesson(10.4, 90.9), lesson(10.9, 91.9)])).toMatchObject({ trend: 'steady' });
  });

  it('fits a line rather than comparing first and last', () => {
    // First and last are equal, but the middle results rise.
    const p = prognosis([lesson(10, 90), lesson(14, 90), lesson(14, 90), lesson(14, 90), lesson(10, 90)]);
    expect(p).toMatchObject({ status: 'ready', cases: 5, wpmChange: 0, trend: 'steady' });
  });

  it('skips results with non-finite values', () => {
    const points = [lesson(10, 90), lesson(Number.NaN, 90), lesson(11, Infinity), lesson(12, 90)];
    expect(prognosis(points)).toEqual({ status: 'not-enough-data', have: 2, need: 1 });
  });
});

describe('weakestKeys', () => {
  it('returns up to 3 scored keys, weakest first, without space or unattempted keys', () => {
    const history: KeyHistory = {
      a: rec(10, 5),
      s: rec(10, 1),
      d: rec(10, 3),
      f: rec(10, 0),
      ' ': rec(10, 9),
      j: rec(0, 0),
    };
    expect(weakestKeys(history)).toEqual(['a', 'd', 's']);
  });

  it('returns fewer keys when fewer are scored', () => {
    expect(weakestKeys({ a: rec(3, 1) })).toEqual(['a']);
    expect(weakestKeys({})).toEqual([]);
  });
});

describe('prescribe', () => {
  const history: KeyHistory = { a: rec(10, 5), s: rec(10, 1), d: rec(10, 3), f: rec(10, 0) };
  const allowed = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' '];

  it('drills the pickTargets keys at the prescription length', () => {
    const targetKeys = pickTargets(weaknessScores(history), history, allowed);
    const direct = generateDrill({ seed: 7, allowedKeys: allowed, targetKeys, length: 120 });
    expect(direct.ok).toBe(true);
    expect(prescribe(history, allowed, 7)).toEqual({
      ok: true,
      seed: 7,
      targetKeys,
      text: direct.ok ? direct.text : '',
    });
    expect(targetKeys).toEqual(['a', 'd', 's']);
  });

  it('gives the same text for the same seed', () => {
    expect(prescribe(history, allowed, 42)).toEqual(prescribe(history, allowed, 42));
  });

  it('passes coach errors through', () => {
    expect(prescribe(history, [' '], 1)).toEqual({ ok: false, error: 'no-allowed-keys' });
  });
});

describe('buildAutopsy', () => {
  it('fills every field from the autopsy functions', () => {
    const r = result([stat('a', 10, 1), stat('s', 10, 4)], { errorTimeline: [1, 4, 0], durationMs: 11_000 });
    const history: KeyHistory = { a: rec(20, 2), s: rec(20, 8), d: rec(5, 0) };
    const recent = [lesson(10, 90), lesson(11, 91), lesson(12, 92)];
    const allowed = ['a', 's', 'd', ' '];
    const report = buildAutopsy({ result: r, history, recent, allowedKeys: allowed, seed: 3 });
    expect(report).toEqual({
      timeOfDeath: timeOfDeath(r.errorTimeline, r.durationMs),
      causeOfDeath: causeOfDeath(r),
      vitals: { wpm: 20, accuracy: 90, errorCount: 5, durationMs: 11_000 },
      prognosis: prognosis(recent),
      prescription: prescribe(history, allowed, 3),
      heatmap: weaknessScores(history),
      weakestKeys: weakestKeys(history),
    });
    expect(report.timeOfDeath?.index).toBe(1);
    expect(report.causeOfDeath?.char).toBe('s');
  });

  it('does not mutate its input', () => {
    const input = deepFreeze({
      result: result([stat('a', 4, 1)]),
      history: { a: rec(4, 1) } as KeyHistory,
      recent: [lesson(10, 90)],
      allowedKeys: ['a', ' '],
      seed: 1,
    });
    expect(() => buildAutopsy(input)).not.toThrow();
  });
});
