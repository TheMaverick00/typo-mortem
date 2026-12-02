import { describe, expect, it } from 'vitest';
import { applyEvent, createSession, type EngineEvent, type Session } from '../../../src/engine';
import { charStates } from '../../../src/ui/charStates';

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

function typed(target: string, keys: string): Session {
  const created = createSession(target);
  if (!created.ok) throw new Error('bad target');
  return [...keys].reduce((s, k, i) => applyEvent(s, key(k, i * 100)), created.session);
}

const states = (s: Session) => charStates(s).map((v) => v.state);

describe('charStates', () => {
  it('starts with current then pending', () => {
    expect(states(typed('asd', ''))).toEqual(['current', 'pending', 'pending']);
  });

  it('marks typed positions done', () => {
    expect(states(typed('asd', 'a'))).toEqual(['done', 'current', 'pending']);
  });

  it('marks a typed position with an error as missed', () => {
    const views = charStates(typed('asd', 'xas'));
    expect(views.map((v) => v.state)).toEqual(['missed', 'done', 'current']);
    expect(views[0]?.hasError).toBe(true);
  });

  it('keeps the cursor position current but flags its error', () => {
    const views = charStates(typed('asd', 'ax'));
    expect(views[1]).toEqual({ char: 's', state: 'current', hasError: true });
  });

  it('has no current position once the session ends', () => {
    expect(states(typed('as', 'as'))).toEqual(['done', 'done']);
  });

  it('keeps the characters, including spaces', () => {
    expect(charStates(typed('a s', '')).map((v) => v.char)).toEqual(['a', ' ', 's']);
  });
});
