import { describe, expect, it } from 'vitest';
import { applyEvent, createSession, type EngineEvent, type Session } from '../../../src/engine';
import { Lesson } from '../../../src/ui/Lesson';
import { possessedKeys } from '../../../src/ui/possessedKeys';
import { VirtualKeyboard } from '../../../src/ui/VirtualKeyboard';
import css from '../../../src/ui/keyboard.css?raw';
import { count, noop, render } from './render';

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

describe('possessedKeys', () => {
  it('is empty for a clean case', () => {
    expect([...possessedKeys(typed('asdf', 'asd'))]).toEqual([]);
  });

  it('holds the expected key for every position with an error, including the current one', () => {
    // Wrong at "s" (then corrected), and wrong now at "f".
    const s = typed('asdf', 'axsdx');
    expect([...possessedKeys(s)].sort()).toEqual(['f', 's']);
  });

  it('uses the key id for shifted characters and space', () => {
    // Wrong at the shifted 'A', then at 'b'.
    expect([...possessedKeys(typed('A b', 'xA x'))].sort()).toEqual(['a', 'b']);
    // Wrong at the space.
    expect([...possessedKeys(typed('a b', 'ax'))]).toEqual([' ']);
  });
});

describe('VirtualKeyboard possessed keys (render)', () => {
  it('cracks and bleeds only the possessed keys, and says so', () => {
    const html = render(VirtualKeyboard, { nextChar: 'a', possessed: new Set(['s', 'a']) });
    expect(count(html, 'is-possessed')).toBe(2);
    expect(count(html, 'class="vk-cracks"')).toBe(2);
    expect(html).toMatch(/class="vk-key is-next is-possessed"[^>]*aria-label="A, next key, missed this case \(session\)"/);
    expect(html).toMatch(/aria-label="S, missed this case \(session\)"/);
    // Drawn before the label, so the label paints on top.
    expect(html).toMatch(/<svg class="vk-cracks"[^>]*>.*?<\/svg><span class="vk-label"/);
  });

  it('draws nothing extra without possessed keys', () => {
    expect(render(VirtualKeyboard, { nextChar: 'a' })).not.toContain('vk-cracks');
  });

  it('keeps cracks and blood out of the middle band where the label sits', () => {
    const html = render(VirtualKeyboard, { possessed: new Set(['s']) });
    const ys = (cls: string) => {
      const d = new RegExp(`class="${cls}" d="([^"]+)"`).exec(html)![1]!;
      const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
      return nums.filter((_, i) => i % 2 === 1);
    };
    for (const y of ys('vk-crack')) expect(y).toBeLessThanOrEqual(26);
    for (const y of ys('vk-blood')) expect(y).toBeGreaterThanOrEqual(80);
    for (const y of ys('vk-drip')) expect(y).toBeGreaterThanOrEqual(80);
  });
});

describe('possessed keys CSS', () => {
  it('comes before the next-key rules, so the highlight wins', () => {
    expect(css.indexOf('.vk-key.is-possessed {')).toBeGreaterThan(-1);
    expect(css.indexOf('.vk-key.is-possessed {')).toBeLessThan(css.indexOf('.vk-key.is-next {'));
  });

  it('never transitions the key background, and hides the tint on the next key, so the highlight switches at once', () => {
    const possessed = /\.vk-key\.is-possessed \{([^}]*)\}/.exec(css)![1]!;
    expect(possessed).not.toContain('transition');
    expect(possessed).not.toContain('background');
    expect(css).toMatch(/\.vk-key\.is-possessed\.is-next::before \{\s*display: none;/);
    expect(css).not.toMatch(/transition:[^;]*background/);
  });

  it('creeps in over at least a second', () => {
    for (const m of css.matchAll(/animation: vk-(?:crack-in|bleed) ([\d.]+)s/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(1);
  });
});

describe('Lesson possessed keys', () => {
  it('passes no possessed keys in Haunted mode', () => {
    const spec = { kind: 'lesson' as const, stageId: 1, target: 'asdf', targetKeys: [] };
    expect(render(Lesson, { spec, mode: 'haunted', onFinish: noop, onLeave: noop })).not.toContain('is-possessed');
  });
});

describe('narrow keyboard labels', () => {
  it('gives Backspace a short label for narrow screens, keeping its full name for screen readers', () => {
    const html = render(VirtualKeyboard, {});
    expect(html).toMatch(/aria-label="Backspace"><span class="vk-label" aria-hidden="true"><span class="vk-label-full">Backspace<\/span><span class="vk-label-short">\u232B<\/span><\/span>/);
    expect(css).toMatch(/@media \(max-width: 30rem\) \{\s*\.vk-label-full \{\s*display: none;/);
  });
});