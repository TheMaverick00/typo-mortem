import { describe, expect, it } from 'vitest';
import { applyEvent, createSession, getResult } from '../../../src/engine';
import type { EngineEvent } from '../../../src/engine';

// Kiro's walkthrough example: target "hi", a 7.9-second blur that must
// not count, and one wrong key at position 1.
const key = (key: string, timestamp: number) =>
  ({ type: 'key', key, timestamp }) as EngineEvent;
const win = (type: 'blur' | 'focus', timestamp: number) =>
  ({ type, timestamp }) as EngineEvent;

describe('hand-written: walkthrough example "hi"', () => {
  it('excludes blurred time and counts one error at position 1', () => {
    const created = createSession('hi');
    if (!created.ok) throw new Error('expected a valid session');

    const events: EngineEvent[] = [
      key('h', 1000),     // clock starts here
      win('blur', 1100),  // 100 ms active, then paused
      win('focus', 9000), // the 7.9 s away does not count
      key('x', 9100),     // wrong key at position 1, active time 200
      key('i', 9300),     // correct, active time 400, session ends
    ];
    const final = events.reduce(applyEvent, created.session);

    expect(final.status).toBe('ended');
    expect(final.totalKeystrokes).toBe(3);
    expect(final.errorAtMs[0]).toBeNull();
    expect(final.errorAtMs[1]).toBe(200);
    expect(final.latencyMs[1]).toBe(400);

    const result = getResult(final);
    expect(result).not.toBeNull();
    expect(result?.durationMs).toBe(400);
    expect(result?.wpm).toBe(60);
    expect(result?.accuracy).toBe(50);
    expect(result?.errorCount).toBe(1);
    expect(result?.errorTimeline).toEqual([1]);
  });
});