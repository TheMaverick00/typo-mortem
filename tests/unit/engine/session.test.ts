import { describe, expect, it } from 'vitest';
import { UNSTARTED, activeAt, start } from '../../../src/engine/clock';
import { applyEvent, createSession } from '../../../src/engine/session';
import type { EngineEvent, KeyInput, Session } from '../../../src/engine/types';

const blur = (timestamp: number): EngineEvent => ({ type: 'blur', timestamp });
const focus = (timestamp: number): EngineEvent => ({ type: 'focus', timestamp });
const key = (k: string, timestamp: number, flags: Partial<KeyInput> = {}): EngineEvent => ({
  type: 'key',
  key: k,
  timestamp,
  repeat: false,
  isComposing: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...flags,
});

/** Applies events in order. */
const run = (start: Session, ...events: EngineEvent[]): Session => events.reduce(applyEvent, start);

/** A fresh session for `target` whose clock is already running since `since`. */
const running = (target: string, since: number): Session => ({
  ...session(target),
  clock: start(UNSTARTED, since),
});

/** Creates a session that the test expects to be valid. */
function session(target: string): Session {
  const result = createSession(target);
  if (!result.ok) throw new Error(`expected a valid target: ${JSON.stringify(result)}`);
  return result.session;
}

describe('createSession', () => {
  it('starts an active session with cursor 0, an unstarted clock and no keystrokes', () => {
    expect(session('abc')).toEqual({
      status: 'active',
      target: 'abc',
      cursor: 0,
      blurred: false,
      clock: { status: 'unstarted' },
      totalKeystrokes: 0,
      errorAtMs: [null, null, null],
      latencyMs: [null, null, null],
      lastCorrectActiveMs: null,
      lastCorrectTimestamp: null,
    });
  });

  it('gives one null slot per target position', () => {
    const s = session('x'.repeat(200));
    expect(s.errorAtMs).toHaveLength(200);
    expect(s.latencyMs).toHaveLength(200);
  });

  it('does not share the error and latency arrays', () => {
    const s = session('ab');
    expect(s.errorAtMs).not.toBe(s.latencyMs);
  });

  it('rejects empty text without creating a session', () => {
    expect(createSession('')).toEqual({ ok: false, error: 'empty' });
  });

  it('rejects non-printable-ASCII text with the index of the first invalid character', () => {
    expect(createSession('ab\ncd')).toEqual({ ok: false, error: 'invalid-character', index: 2 });
    expect(createSession('café')).toEqual({ ok: false, error: 'invalid-character', index: 3 });
  });

  it('rejects text longer than 1000 characters and accepts exactly 1000', () => {
    expect(createSession('a'.repeat(1001))).toEqual({ ok: false, error: 'too-long' });
    expect(createSession('a'.repeat(1000)).ok).toBe(true);
  });
});

describe('applyEvent: blur and focus', () => {
  it('pauses a running clock on blur', () => {
    const s = applyEvent(running('abc', 1000), blur(1400));
    expect(s.blurred).toBe(true);
    expect(s.clock).toEqual({ status: 'paused', accumulatedMs: 400 });
    expect(activeAt(s.clock, 9000)).toBe(400);
  });

  it('resumes on focus, excluding the blurred time', () => {
    const s = run(running('abc', 1000), blur(1400), focus(5000));
    expect(s.blurred).toBe(false);
    expect(s.clock.status).toBe('running');
    expect(activeAt(s.clock, 5000)).toBe(400);
    expect(activeAt(s.clock, 5600)).toBe(1000);
  });

  it('adds up several blur/focus gaps', () => {
    const s = run(running('abc', 0), blur(100), focus(1000), blur(1200), focus(9000));
    expect(activeAt(s.clock, 9050)).toBe(350);
  });

  it('leaves the clock unstarted when blurred before it starts', () => {
    const blurred = applyEvent(session('abc'), blur(100));
    expect(blurred.blurred).toBe(true);
    expect(blurred.clock).toEqual({ status: 'unstarted' });

    const refocused = applyEvent(blurred, focus(5000));
    expect(refocused.blurred).toBe(false);
    expect(refocused.clock).toEqual({ status: 'unstarted' });
  });

  it('ignores a blur while already blurred', () => {
    const once = applyEvent(running('abc', 0), blur(100));
    const twice = applyEvent(once, blur(900));
    expect(twice).toBe(once);
    expect(activeAt(twice.clock, 5000)).toBe(100);
  });

  it('ignores a focus while not blurred', () => {
    const s = running('abc', 0);
    expect(applyEvent(s, focus(500))).toBe(s);
  });

  it('does not change anything but the blur flag and the clock', () => {
    const before = running('abc', 0);
    const after = run(before, blur(100), focus(200));
    expect({ ...after, clock: before.clock }).toEqual(before);
  });
});

describe('applyEvent: keystrokes', () => {
  it('starts the clock on a correct first key', () => {
    const s = applyEvent(session('ab'), key('a', 1000));
    expect(s.clock.status).toBe('running');
    expect(activeAt(s.clock, 1500)).toBe(500);
  });

  it('starts the clock on a wrong first key', () => {
    const s = applyEvent(session('ab'), key('x', 1000));
    expect(s.clock.status).toBe('running');
    expect(activeAt(s.clock, 1250)).toBe(250);
    expect(s.cursor).toBe(0);
    expect(s.errorAtMs).toEqual([0, null]);
  });

  it('advances the cursor and counts a correct keystroke', () => {
    const s = run(session('abc'), key('a', 0), key('b', 100));
    expect(s.cursor).toBe(2);
    expect(s.totalKeystrokes).toBe(2);
    expect(s.errorAtMs).toEqual([null, null, null]);
  });

  it('records an error at the cursor with its active time and does not advance', () => {
    const s = run(session('abc'), key('a', 1000), key('x', 1300));
    expect(s.cursor).toBe(1);
    expect(s.errorAtMs).toEqual([null, 300, null]);
    expect(s.totalKeystrokes).toBe(2);
  });

  it('keeps one error per position for repeated wrong keys but counts every keystroke', () => {
    const s = run(session('ab'), key('x', 0), key('y', 100), key('z', 200), key('a', 300));
    expect(s.errorAtMs).toEqual([0, null]);
    expect(s.totalKeystrokes).toBe(4);
    expect(s.cursor).toBe(1);
  });

  it('records separate errors at separate positions', () => {
    const s = run(session('abc'), key('x', 0), key('a', 50), key('a', 120), key('b', 200));
    expect(s.errorAtMs).toEqual([0, 120, null]);
  });

  it('is case-sensitive and treats space as " "', () => {
    const s = run(session('A b'), key('a', 0), key('A', 10), key(' ', 20), key('b', 30));
    expect(s.errorAtMs).toEqual([0, null, null]);
    expect(s.cursor).toBe(3);
  });

  it('counts a single non-ASCII character as an incorrect keystroke', () => {
    const s = applyEvent(session('e'), key('\u00e9', 0));
    expect(s.errorAtMs).toEqual([0]);
    expect(s.totalKeystrokes).toBe(1);
  });

  it.each([
    ['a repeat', key('a', 0, { repeat: true })],
    ['IME composition', key('a', 0, { isComposing: true })],
    ['Ctrl', key('a', 0, { ctrlKey: true })],
    ['Meta', key('a', 0, { metaKey: true })],
    ['Alt', key('a', 0, { altKey: true })],
    ['Backspace', key('Backspace', 0)],
    ['Enter', key('Enter', 0)],
    ['Shift', key('Shift', 0)],
  ])('ignores %s and returns the same state', (_name, event) => {
    const s = session('a');
    expect(applyEvent(s, event)).toBe(s);
  });

  it('does not start the clock on an ignored key', () => {
    const s = applyEvent(session('a'), key('Backspace', 500));
    expect(s.clock).toEqual({ status: 'unstarted' });
  });

  it('ignores keys while blurred, before and after the clock starts', () => {
    const beforeStart = applyEvent(session('ab'), blur(0));
    expect(applyEvent(beforeStart, key('a', 10))).toBe(beforeStart);

    const afterStart = run(session('ab'), key('a', 0), blur(50));
    expect(applyEvent(afterStart, key('b', 60))).toBe(afterStart);
    expect(applyEvent(afterStart, key('x', 60))).toBe(afterStart);
  });

  it('accepts keys again after focus returns', () => {
    const s = run(session('ab'), key('a', 0), blur(50), key('b', 60), focus(500), key('b', 600));
    expect(s.cursor).toBe(2);
    expect(s.totalKeystrokes).toBe(2);
  });

  it('processes events in the order given', () => {
    const s = run(session('ab'), key('b', 0), key('a', 10), key('b', 20));
    expect(s.errorAtMs).toEqual([0, null]);
    expect(s.cursor).toBe(2);
  });

  it('never lowers the recorded error time for an earlier timestamp', () => {
    const s = run(session('ab'), key('a', 1000), key('x', 400));
    expect(s.errorAtMs).toEqual([null, 0]);
    const t = run(session('abc'), key('a', 0), key('b', 800), key('x', 300));
    expect(t.errorAtMs).toEqual([null, null, 800]);
  });

  it('does not mutate the previous state (keystrokes)', () => {
    const before = session('ab');
    const snapshot = structuredClone(before);
    run(before, key('x', 0), key('a', 10), blur(20), focus(30));
    expect(before).toEqual(snapshot);
  });
});

describe('applyEvent: latency samples', () => {
  it('records no sample for the first correct key', () => {
    const s = applyEvent(session('abc'), key('a', 1000));
    expect(s.latencyMs).toEqual([null, null, null]);
  });

  it('records no sample for the first correct key even after wrong keys', () => {
    const s = run(session('abc'), key('x', 0), key('y', 400), key('a', 900));
    expect(s.latencyMs).toEqual([null, null, null]);
  });

  it('measures active time between consecutive correct keys', () => {
    const s = run(session('abc'), key('a', 1000), key('b', 1150), key('c', 1400));
    expect(s.latencyMs).toEqual([null, 150, 250]);
  });

  it('does not reset the measurement or create a sample on wrong keys', () => {
    const s = run(session('ab'), key('a', 0), key('x', 100), key('y', 200));
    expect(s.latencyMs).toEqual([null, null]);
    const t = applyEvent(s, key('b', 300));
    expect(t.latencyMs).toEqual([null, 300]);
  });

  it('excludes paused time', () => {
    const s = run(session('ab'), key('a', 0), blur(100), focus(5100), key('b', 5200));
    expect(s.latencyMs).toEqual([null, 200]);
  });

  it('gives 0 for a timestamp equal to the previous correct key', () => {
    const s = run(session('ab'), key('a', 100), key('b', 100));
    expect(s.latencyMs).toEqual([null, 0]);
  });

  it('gives 0 for a timestamp earlier than the previous correct key', () => {
    const s = run(session('ab'), key('a', 500), key('b', 400));
    expect(s.latencyMs).toEqual([null, 0]);
  });

  it('gives 0 for an earlier timestamp even when a later wrong key came in between', () => {
    const s = run(session('ab'), key('a', 100), key('x', 300), key('b', 100));
    expect(s.latencyMs).toEqual([null, 0]);
  });

  it('keeps measuring from the clamped time after an earlier timestamp', () => {
    const s = run(session('abc'), key('a', 500), key('b', 400), key('c', 700));
    expect(s.latencyMs).toEqual([null, 0, 200]);
  });

  it('records the last correct keystroke time', () => {
    const s = run(session('abc'), key('a', 1000), key('x', 1200), key('b', 1300));
    expect(s.lastCorrectActiveMs).toBe(300);
    expect(s.lastCorrectTimestamp).toBe(1300);
  });
});

describe('applyEvent: session end', () => {
  it('stays active until the final character is typed', () => {
    const s = run(session('abc'), key('a', 0), key('b', 100));
    expect(s.status).toBe('active');
    expect(s.clock.status).toBe('running');
  });

  it('ends on the final correct key and stops the clock at its active time', () => {
    const s = run(session('abc'), key('a', 1000), key('b', 1100), key('c', 1450));
    expect(s.status).toBe('ended');
    expect(s.cursor).toBe(3);
    expect(s.clock).toEqual({ status: 'stopped', accumulatedMs: 450 });
    expect(activeAt(s.clock, 99_999)).toBe(450);
  });

  it('records the final key like any other correct key', () => {
    const s = run(session('ab'), key('a', 0), key('x', 50), key('b', 200));
    expect(s.latencyMs).toEqual([null, 200]);
    expect(s.errorAtMs).toEqual([null, 50]);
    expect(s.totalKeystrokes).toBe(3);
  });

  it('does not end on a wrong key at the final position', () => {
    const s = run(session('ab'), key('a', 0), key('x', 100));
    expect(s.status).toBe('active');
  });

  it('ends a one-character target on its first correct key, with zero duration', () => {
    const s = applyEvent(session('a'), key('a', 5000));
    expect(s.status).toBe('ended');
    expect(s.clock).toEqual({ status: 'stopped', accumulatedMs: 0 });
    expect(s.latencyMs).toEqual([null]);
  });

  it('ends a one-character target after wrong keys', () => {
    const s = run(session('a'), key('x', 0), key('y', 100), key('a', 300));
    expect(s.status).toBe('ended');
    expect(s.clock).toEqual({ status: 'stopped', accumulatedMs: 300 });
  });

  it('excludes paused time from the stopped clock', () => {
    const s = run(session('ab'), key('a', 0), blur(100), focus(9100), key('b', 9200));
    expect(s.clock).toEqual({ status: 'stopped', accumulatedMs: 200 });
  });

  it.each([
    ['a correct-looking key', key('a', 2000)],
    ['a wrong key', key('x', 2000)],
    ['an ignored key', key('Backspace', 2000)],
    ['a blur', blur(2000)],
    ['a focus', focus(2000)],
  ])('ignores %s after the end and returns the same state', (_name, event) => {
    const ended = run(session('ab'), key('a', 0), key('b', 100));
    expect(applyEvent(ended, event)).toBe(ended);
  });

  it('ignores a focus after the end even when the window was blurred', () => {
    const ended = run(session('a'), key('a', 0), blur(10));
    expect(ended.blurred).toBe(false);
    expect(applyEvent(ended, focus(20))).toBe(ended);
  });
});

describe('applyEvent: non-finite timestamps', () => {
  const bad = [NaN, Infinity, -Infinity];

  it.each(bad)('ignores a first key at %d and leaves the clock unstarted', (t) => {
    const s = session('ab');
    expect(applyEvent(s, key('a', t))).toBe(s);
    expect(applyEvent(s, key('x', t))).toBe(s);
  });

  it.each(bad)('ignores correct and wrong keys at %d mid-session', (t) => {
    const s = run(session('abc'), key('a', 0));
    expect(applyEvent(s, key('b', t))).toBe(s);
    expect(applyEvent(s, key('x', t))).toBe(s);
  });

  it.each(bad)('ignores blur and focus at %d', (t) => {
    const focused = run(session('abc'), key('a', 0));
    expect(applyEvent(focused, blur(t))).toBe(focused);
    const blurred = applyEvent(focused, blur(100));
    expect(applyEvent(blurred, focus(t))).toBe(blurred);
  });

  it('keeps processing normally after an ignored event', () => {
    const s = run(session('ab'), key('a', 0), key('b', NaN), key('b', 250));
    expect(s.status).toBe('ended');
    expect(s.latencyMs).toEqual([null, 250]);
  });

  it.each([1e300, -1e300])('ignores keys, blur and focus at %d', (t) => {
    const fresh = session('ab');
    expect(applyEvent(fresh, key('a', t))).toBe(fresh);
    const running = applyEvent(fresh, key('a', 0));
    expect(applyEvent(running, key('b', t))).toBe(running);
    expect(applyEvent(running, key('x', t))).toBe(running);
    expect(applyEvent(running, blur(t))).toBe(running);
    const blurred = applyEvent(running, blur(100));
    expect(applyEvent(blurred, focus(t))).toBe(blurred);
  });
});

describe('applyEvent: timestamp rounding', () => {
  it('rounds key timestamps to whole milliseconds before measuring', () => {
    const s = run(session('abc'), key('a', 100.4), key('x', 150.5), key('b', 300.6), key('c', 400.49));
    expect(s.errorAtMs).toEqual([null, 51, null]);
    expect(s.latencyMs).toEqual([null, 201, 99]);
    expect(s.clock).toEqual({ status: 'stopped', accumulatedMs: 300 });
    expect(s.lastCorrectTimestamp).toBe(400);
  });

  it('rounds blur and focus timestamps', () => {
    const s = run(session('ab'), key('a', 0.2), blur(100.7), focus(5000.2), key('b', 5100.5));
    expect(s.latencyMs).toEqual([null, 202]);
    expect(s.clock).toEqual({ status: 'stopped', accumulatedMs: 202 });
  });

  it('gives whole-millisecond results with the fractional values from the probe', () => {
    const plain = run(session('ab'), key('a', 100.2), key('b', 300.4));
    const gapped = run(session('ab'), key('a', 100.2), blur(100.2), focus(800.2), key('b', 1000.4));
    expect(plain.clock).toEqual({ status: 'stopped', accumulatedMs: 200 });
    expect(gapped.clock).toEqual(plain.clock);
  });

  it('treats timestamps that round to the same millisecond as equal (R8.4 latency 0)', () => {
    const s = run(session('ab'), key('a', 100.4), key('b', 99.6));
    expect(s.latencyMs).toEqual([null, 0]);
  });
});
