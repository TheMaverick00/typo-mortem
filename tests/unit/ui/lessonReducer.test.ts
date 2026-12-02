import { describe, expect, it } from 'vitest';
import type { EngineEvent, Session } from '../../../src/engine';
import { INITIAL_LESSON, lessonReducer, type LessonState } from '../../../src/ui/lessonReducer';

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

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

const start = (target: string) => lessonReducer(INITIAL_LESSON, { type: 'start', target });
const sessionOf = (s: LessonState): Session => {
  if (s.phase === 'idle') throw new Error('no session');
  return s.session;
};

describe('lessonReducer', () => {
  it('starts an active session at cursor 0', () => {
    const s = start('as');
    expect(s.phase).toBe('active');
    expect(sessionOf(s)).toMatchObject({ target: 'as', cursor: 0, status: 'active' });
  });

  it('throws on an invalid target', () => {
    expect(() => start('')).toThrow(/empty/);
  });

  it('ignores events while idle', () => {
    expect(lessonReducer(INITIAL_LESSON, { type: 'event', event: key('a', 0) })).toBe(INITIAL_LESSON);
  });

  it('replaces the session with a new object and never mutates the old one', () => {
    const before = deepFreeze(start('as'));
    const after = lessonReducer(before, { type: 'event', event: key('a', 10) });
    expect(after).not.toBe(before);
    expect(sessionOf(after)).not.toBe(sessionOf(before));
    expect(sessionOf(before).cursor).toBe(0);
    expect(sessionOf(after).cursor).toBe(1);
  });

  it('returns the same state for an event the engine ignores', () => {
    const s = start('as');
    expect(lessonReducer(s, { type: 'event', event: key('Shift', 10) })).toBe(s);
  });

  it('moves to ended on the last correct key, then ignores events', () => {
    let s = start('as');
    s = lessonReducer(s, { type: 'event', event: key('a', 0) });
    s = lessonReducer(s, { type: 'event', event: key('s', 100) });
    expect(s.phase).toBe('ended');
    expect(lessonReducer(s, { type: 'event', event: key('x', 200) })).toBe(s);
  });

  it('passes blur and focus through to the engine', () => {
    let s = start('as');
    s = lessonReducer(s, { type: 'event', event: { type: 'blur', timestamp: 5 } });
    expect(sessionOf(s).blurred).toBe(true);
    s = lessonReducer(s, { type: 'event', event: { type: 'focus', timestamp: 9 } });
    expect(sessionOf(s).blurred).toBe(false);
  });

  it('restarts from ended with a fresh session', () => {
    let s = start('a');
    s = lessonReducer(s, { type: 'event', event: key('a', 0) });
    s = lessonReducer(s, { type: 'start', target: 'a' });
    expect(s.phase).toBe('active');
    expect(sessionOf(s).cursor).toBe(0);
  });
});
