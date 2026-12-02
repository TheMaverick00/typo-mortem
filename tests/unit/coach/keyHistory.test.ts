import { describe, expect, it } from 'vitest';
import { EMPTY_HISTORY, meanLatency, mergeResult, type KeyHistory } from '../../../src/coach/keyHistory';
import type { KeyStat, Result } from '../../../src/engine';

const result = (keyStats: KeyStat[]): Result => ({
  durationMs: 1000,
  wpm: 0,
  accuracy: 0,
  totalKeystrokes: 0,
  errorCount: 0,
  keyStats,
  errorTimeline: [0],
});

const stat = (char: string, attempts: number, errors: number, meanLatencyMs: number | null): KeyStat => ({
  char,
  attempts,
  errors,
  meanLatencyMs,
});

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

describe('mergeResult', () => {
  it('merges into an empty history', () => {
    const h = mergeResult(EMPTY_HISTORY, result([stat('a', 4, 1, 200)]));
    expect(h).toEqual({ a: { attempts: 4, errors: 1, latencySumMs: 800, latencySamples: 4 } });
    expect(meanLatency(h.a!)).toBe(200);
  });

  it('adds to an existing key and weights each mean by that result’s attempts', () => {
    let h = mergeResult(EMPTY_HISTORY, result([stat('a', 2, 0, 100)]));
    h = mergeResult(h, result([stat('a', 6, 3, 300)]));
    expect(h.a).toEqual({ attempts: 8, errors: 3, latencySumMs: 2000, latencySamples: 8 });
    expect(meanLatency(h.a!)).toBe(250);
  });

  it('keeps keys that are not in the result', () => {
    const before = mergeResult(EMPTY_HISTORY, result([stat('s', 3, 1, 150)]));
    const after = mergeResult(before, result([stat('a', 1, 0, null)]));
    expect(after.s).toEqual(before.s);
    expect(Object.keys(after).sort()).toEqual(['a', 's']);
  });

  it('adds counts but no latency for a null mean', () => {
    const h = mergeResult(EMPTY_HISTORY, result([stat('a', 3, 2, null)]));
    expect(h.a).toEqual({ attempts: 3, errors: 2, latencySumMs: 0, latencySamples: 0 });
    expect(meanLatency(h.a!)).toBeNull();
  });

  it('skips a mean above 2000 ms but still adds attempts and errors', () => {
    let h = mergeResult(EMPTY_HISTORY, result([stat('a', 2, 0, 100)]));
    h = mergeResult(h, result([stat('a', 5, 2, 2000.5)]));
    expect(h.a).toEqual({ attempts: 7, errors: 2, latencySumMs: 200, latencySamples: 2 });
    expect(meanLatency(h.a!)).toBe(100);
  });

  it('keeps a mean of exactly 2000 ms', () => {
    const h = mergeResult(EMPTY_HISTORY, result([stat('a', 1, 0, 2000)]));
    expect(meanLatency(h.a!)).toBe(2000);
  });

  it('ignores negative and non-finite numbers in a result', () => {
    const h = mergeResult(
      EMPTY_HISTORY,
      result([stat('a', Number.NaN, 2, 100), stat('s', 3, 9, -5), stat('d', 2, -1, Infinity)]),
    );
    expect(h.a).toEqual({ attempts: 0, errors: 0, latencySumMs: 0, latencySamples: 0 });
    expect(h.s).toEqual({ attempts: 3, errors: 3, latencySumMs: 0, latencySamples: 0 });
    expect(h.d).toEqual({ attempts: 2, errors: 0, latencySumMs: 0, latencySamples: 0 });
  });

  it('never mutates the input history or result', () => {
    const history: KeyHistory = deepFreeze(mergeResult(EMPTY_HISTORY, result([stat('a', 1, 0, 100)])));
    const incoming = deepFreeze(result([stat('a', 1, 1, 300), stat('s', 2, 0, 120)]));
    const next = mergeResult(history, incoming);
    expect(next).not.toBe(history);
    expect(history).toEqual({ a: { attempts: 1, errors: 0, latencySumMs: 100, latencySamples: 1 } });
  });

  it('treats toString and __proto__ as ordinary keys', () => {
    const h = mergeResult(EMPTY_HISTORY, result([stat('toString', 1, 0, 100), stat('__proto__', 2, 1, null)]));
    expect(Object.hasOwn(h, 'toString')).toBe(true);
    expect(Object.hasOwn(h, '__proto__')).toBe(true);
    expect(Object.getPrototypeOf(h)).toBe(Object.prototype);
    expect(JSON.parse(JSON.stringify(h))).toEqual(h);
  });

  it('keeps space as a key', () => {
    expect(mergeResult(EMPTY_HISTORY, result([stat(' ', 5, 0, 90)]))[' ']?.attempts).toBe(5);
  });
});

describe('meanLatency', () => {
  it('is null with no samples', () => {
    expect(meanLatency({ attempts: 4, errors: 0, latencySumMs: 0, latencySamples: 0 })).toBeNull();
  });

  it('divides the sum by the samples', () => {
    expect(meanLatency({ attempts: 4, errors: 0, latencySumMs: 600, latencySamples: 3 })).toBe(200);
  });
});
