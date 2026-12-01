import { describe, expect, it } from 'vitest';
import { getResult } from '../../../src/engine/result';
import { applyEvent, createSession } from '../../../src/engine/session';
import type { EngineEvent, Session } from '../../../src/engine/types';

const blur = (timestamp: number): EngineEvent => ({ type: 'blur', timestamp });
const focus = (timestamp: number): EngineEvent => ({ type: 'focus', timestamp });
const key = (k: string, timestamp: number): EngineEvent => ({
  type: 'key',
  key: k,
  timestamp,
  repeat: false,
  isComposing: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
});

function run(target: string, ...events: EngineEvent[]): Session {
  const created = createSession(target);
  if (!created.ok) throw new Error('invalid target');
  return events.reduce(applyEvent, created.session);
}

describe('getResult', () => {
  it('is null for a session that has not ended', () => {
    expect(getResult(run('abc'))).toBeNull();
    expect(getResult(run('abc', key('a', 0), key('b', 100)))).toBeNull();
  });

  it('computes every field for a known short session', () => {
    const s = run('abc', key('a', 1000), key('x', 1100), key('b', 1200), key('c', 1600));
    expect(getResult(s)).toEqual({
      durationMs: 600,
      wpm: 60, // 3 chars / 5 / 0.01 min
      accuracy: 66.7, // (3 − 1) / 3 × 100
      totalKeystrokes: 4,
      errorCount: 1,
      keyStats: [
        { char: 'a', attempts: 1, errors: 0, meanLatencyMs: null },
        { char: 'b', attempts: 1, errors: 1, meanLatencyMs: 200 },
        { char: 'c', attempts: 1, errors: 0, meanLatencyMs: 400 },
      ],
      errorTimeline: [1],
    });
  });

  it('gives accuracy 100 and no errors for a perfect session', () => {
    const result = getResult(run('hi', key('h', 0), key('i', 6000)));
    expect(result).toMatchObject({ durationMs: 6000, accuracy: 100, errorCount: 0, errorTimeline: [0, 0] });
    expect(result?.wpm).toBeCloseTo(4, 10); // 2 chars / 5 / 0.1 min
  });

  it('excludes paused time from the duration, WPM and latency', () => {
    const s = run('ab', key('a', 0), blur(100), focus(10_100), key('b', 10_200));
    expect(getResult(s)).toMatchObject({
      durationMs: 200,
      wpm: 120,
      keyStats: [
        { char: 'a', attempts: 1, errors: 0, meanLatencyMs: null },
        { char: 'b', attempts: 1, errors: 0, meanLatencyMs: 200 },
      ],
      errorTimeline: [0],
    });
  });

  it('places errors in 5-second buckets of active time, keeping empty trailing buckets', () => {
    const s = run('abcd', key('x', 0), key('a', 100), key('b', 5000), key('y', 6000), key('c', 7000), key('d', 16_000));
    expect(getResult(s)?.errorTimeline).toEqual([1, 1, 0, 0]);
  });

  it('handles a zero-duration session: WPM 0, timeline [0]', () => {
    expect(getResult(run('a', key('a', 5000)))).toEqual({
      durationMs: 0,
      wpm: 0,
      accuracy: 100,
      totalKeystrokes: 1,
      errorCount: 0,
      keyStats: [{ char: 'a', attempts: 1, errors: 0, meanLatencyMs: null }],
      errorTimeline: [0],
    });
  });

  it('counts an error at time 0 in a zero-duration session', () => {
    const result = getResult(run('a', key('x', 300), key('a', 300)));
    expect(result).toMatchObject({ durationMs: 0, accuracy: 0, errorCount: 1, totalKeystrokes: 2, errorTimeline: [1] });
  });

  it('counts repeated wrong keys once as an error but every time as a keystroke', () => {
    const result = getResult(run('ab', key('a', 0), key('x', 10), key('y', 20), key('z', 30), key('b', 40)));
    expect(result).toMatchObject({ errorCount: 1, totalKeystrokes: 5, accuracy: 50 });
  });

  it('does not change the session', () => {
    const s = run('ab', key('a', 0), key('b', 100));
    const before = structuredClone(s);
    getResult(s);
    expect(s).toEqual(before);
  });

  it.each([1e300, -1e300])('does not throw after a key at %d, which is ignored', (t) => {
    const s = run('ab', key('a', 0), key('b', t), key('b', 300));
    expect(() => getResult(s)).not.toThrow();
    expect(getResult(s)).toMatchObject({ durationMs: 300, totalKeystrokes: 2, errorTimeline: [0] });
  });

  it('does not throw for a session spanning the whole accepted range', () => {
    const s = run('ab', key('a', -1e10), key('b', 1e10));
    expect(() => getResult(s)).not.toThrow();
    expect(getResult(s)?.durationMs).toBe(2e10);
    expect(getResult(s)?.errorTimeline).toHaveLength(4_000_001);
  });

  it('is unaffected by events with non-finite timestamps', () => {
    const s = run('aba', key('a', 0), key('b', Infinity), key('x', NaN), key('b', 200), key('a', -Infinity), key('a', 500));
    expect(() => getResult(s)).not.toThrow();
    expect(getResult(s)).toMatchObject({
      durationMs: 500,
      totalKeystrokes: 3,
      errorCount: 0,
      errorTimeline: [0],
      keyStats: [
        { char: 'a', attempts: 2, errors: 0, meanLatencyMs: 300 },
        { char: 'b', attempts: 1, errors: 0, meanLatencyMs: 200 },
      ],
    });
  });
});
