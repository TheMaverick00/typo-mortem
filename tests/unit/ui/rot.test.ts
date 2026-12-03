import { describe, expect, it } from 'vitest';
import { applyEvent, createSession, type EngineEvent, type Session } from '../../../src/engine';
import { ROT_DELAY, ROT_SPAN, rotLevel } from '../../../src/ui/rot';
import { TargetText } from '../../../src/ui/TargetText';
import { render } from './render';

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

/** The spans of the visible passage, in order. */
const spans = (html: string) => [...html.matchAll(/<span class="(ch[^"]*)"(?: style="([^"]*)")?>/g)].map((m) => ({ cls: m[1]!, style: m[2] }));

describe('rotLevel', () => {
  it('keeps the cursor, the text after it and the few letters just behind it fresh', () => {
    expect(rotLevel(10, 10)).toBe(0);
    expect(rotLevel(11, 10)).toBe(0);
    for (let b = 1; b <= ROT_DELAY; b++) expect(rotLevel(10 - b, 10)).toBe(0);
  });

  it('grows with distance behind the cursor and is full after delay plus span', () => {
    const cursor = 40;
    expect(rotLevel(cursor - ROT_DELAY - 1, cursor)).toBeCloseTo(0.05, 10);
    expect(rotLevel(cursor - ROT_DELAY - ROT_SPAN / 2, cursor)).toBeCloseTo(0.5, 10);
    expect(rotLevel(cursor - ROT_DELAY - ROT_SPAN, cursor)).toBe(1);
    expect(rotLevel(0, 1000)).toBe(1);
  });

  it('is 0 for unsafe input', () => {
    expect(rotLevel(Number.NaN, 5)).toBe(0);
    expect(rotLevel(1, Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('TargetText rot (render)', () => {
  const target = 'asdfasdfasdfasdfasdfasdfasdf';

  it('rots only done letters, never the current or pending ones, when rot is on', () => {
    const session = typed(target, target.slice(0, 24));
    const all = spans(render(TargetText, { session, rot: true }));
    expect(all[24]!.cls).toBe('ch ch-current');
    expect(all[24]!.style).toBeUndefined();
    for (const s of all.slice(25)) expect(s).toEqual({ cls: 'ch ch-pending', style: undefined });
    expect(all[23]!.cls).toBe('ch ch-done');
    expect(all[0]!.cls).toBe('ch ch-done ch-rot');
    expect(all[0]!.style).toBe('--rot:1');
  });

  it('never rots missed letters or space marks', () => {
    const session = typed('a sdfasdfasdfasdfasdfasdfasdfa', 'x' + 'a sdfasdfasdfasdfasdfasdfasdf');
    const all = spans(render(TargetText, { session, rot: true }));
    expect(all[0]!.cls).toBe('ch ch-missed ch-error');
    expect(all[1]!.cls).toBe('ch ch-done ch-space');
  });

  it('leaves the passage untouched when rot is off (Haunted)', () => {
    const html = render(TargetText, { session: typed(target, target.slice(0, 24)) });
    expect(html).not.toContain('ch-rot');
    expect(html).not.toContain('--rot');
  });
});