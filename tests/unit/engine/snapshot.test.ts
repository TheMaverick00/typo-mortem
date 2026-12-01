import { describe, expect, it } from 'vitest';
import { getResult } from '../../../src/engine/result';
import { applyEvent, createSession } from '../../../src/engine/session';
import { getSnapshot } from '../../../src/engine/snapshot';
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

describe('getSnapshot', () => {
  it('reports zeros before the first keystroke, at any timestamp', () => {
    expect(getSnapshot(run('abc'), 99_999)).toEqual({
      cursor: 0,
      errorCount: 0,
      totalKeystrokes: 0,
      attempted: 0,
      activeMs: 0,
      wpm: 0,
      accuracy: 0,
    });
  });

  it('reports zeros before the first keystroke even after ignored keys and a blur', () => {
    const s = run('abc', key('Shift', 10), blur(20), focus(30));
    expect(getSnapshot(s, 5000)).toMatchObject({ activeMs: 0, wpm: 0, accuracy: 0 });
  });

  it('reports correct values mid-session', () => {
    const s = run('abcdef', key('a', 1000), key('x', 1500), key('b', 2000), key('c', 3000));
    expect(getSnapshot(s, 7000)).toEqual({
      cursor: 3,
      errorCount: 1,
      totalKeystrokes: 4,
      attempted: 3,
      activeMs: 6000,
      wpm: 6, // 3 chars / 5 / 0.1 min
      accuracy: 66.7,
    });
  });

  it('counts the position at the cursor as attempted once it has an error', () => {
    const s = run('abc', key('a', 0), key('x', 100));
    expect(getSnapshot(s, 1000)).toMatchObject({ cursor: 1, attempted: 2, errorCount: 1, accuracy: 50 });
  });

  it('gives WPM 0 when active time is zero', () => {
    const s = run('abc', key('a', 500));
    expect(getSnapshot(s, 500)).toMatchObject({ activeMs: 0, wpm: 0, accuracy: 100 });
  });

  it('freezes active time while blurred', () => {
    const s = run('abc', key('a', 0), blur(400));
    expect(getSnapshot(s, 400).activeMs).toBe(400);
    expect(getSnapshot(s, 60_000).activeMs).toBe(400);
  });

  it('excludes paused time after focus returns', () => {
    const s = run('abc', key('a', 0), blur(400), focus(10_000));
    expect(getSnapshot(s, 10_600).activeMs).toBe(1000);
  });

  it('returns the final values for an ended session at any timestamp', () => {
    const s = run('ab', key('a', 0), key('x', 100), key('b', 300));
    const result = getResult(s);
    for (const t of [300, 301, 1_000_000, -5]) {
      const snap = getSnapshot(s, t);
      expect(snap.activeMs).toBe(result?.durationMs);
      expect(snap.wpm).toBe(result?.wpm);
      expect(snap.accuracy).toBe(result?.accuracy);
    }
  });

  it('never lowers active time for a timestamp earlier than the last event', () => {
    const s = run('abc', key('a', 0), key('b', 800));
    expect(getSnapshot(s, 300).activeMs).toBe(800);
    expect(getSnapshot(s, -1000).activeMs).toBe(800);
    expect(getSnapshot(s, 900).activeMs).toBe(900);
  });

  it('does not change the session', () => {
    const s = run('abc', key('a', 0), key('x', 50));
    const before = structuredClone(s);
    getSnapshot(s, 1000);
    expect(s).toEqual(before);
  });
});
