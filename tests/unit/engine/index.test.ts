import { describe, expect, it } from 'vitest';
import * as engine from '../../../src/engine';
import { applyEvent, createSession, getResult, getSnapshot, type EngineEvent, type Session } from '../../../src/engine';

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

describe('engine public API', () => {
  it('exports exactly createSession, applyEvent, getResult and getSnapshot at runtime', () => {
    expect(Object.keys(engine).sort()).toEqual(['applyEvent', 'createSession', 'getResult', 'getSnapshot']);
  });

  it('runs a whole session through the public entry point', () => {
    const created = createSession('hi');
    if (!created.ok) throw new Error('expected a valid target');
    const events: EngineEvent[] = [
      key('h', 1000),
      { type: 'blur', timestamp: 1100 },
      { type: 'focus', timestamp: 9000 },
      key('x', 9100),
      key('i', 9300),
    ];
    const ended: Session = events.reduce(applyEvent, created.session);

    const result = getResult(ended);
    expect(result).toEqual({
      durationMs: 400,
      wpm: 60,
      accuracy: 50,
      totalKeystrokes: 3,
      errorCount: 1,
      keyStats: [
        { char: 'h', attempts: 1, errors: 0, meanLatencyMs: null },
        { char: 'i', attempts: 1, errors: 1, meanLatencyMs: 400 },
      ],
      errorTimeline: [1],
    });
    expect(getSnapshot(ended, 9300)).toMatchObject({
      activeMs: result?.durationMs,
      wpm: result?.wpm,
      accuracy: result?.accuracy,
    });
  });

  it('returns the validation error for an invalid target', () => {
    expect(createSession('')).toEqual({ ok: false, error: 'empty' });
  });
});
