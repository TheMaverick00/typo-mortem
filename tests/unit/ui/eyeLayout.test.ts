import { describe, expect, it } from 'vitest';
import { Eyes } from '../../../src/ui/Eyes';
import {
  BLINK_MAX_S,
  BLINK_MIN_S,
  EYES_BOTTOM,
  EYES_MAX,
  EYES_TOP,
  eyeCount,
  eyeLayout,
} from '../../../src/ui/eyeLayout';
import { Lesson } from '../../../src/ui/Lesson';
import { textSeed } from '../../../src/ui/seed';
import { count, noop, render } from './render';
import css from '../../../src/ui/eyes.css?raw';

describe('eyeCount', () => {
  it('opens the first pair at 2 errors, one more every 2, up to 6', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 10, 12, 50].map((n) => eyeCount('nightmare', n))).toEqual([0, 0, 1, 1, 2, 2, 3, 5, 6, 6]);
  });

  it('is always 0 in Haunted mode, and for unsafe counts', () => {
    expect(eyeCount('haunted', 20)).toBe(0);
    expect(eyeCount('nightmare', -3)).toBe(0);
    expect(eyeCount('nightmare', Number.NaN)).toBe(0);
    expect(eyeCount('nightmare', Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('eyeLayout', () => {
  it('gives the same layout for the same seed, and alternates sides starting left', () => {
    expect(eyeLayout(42)).toEqual(eyeLayout(42));
    expect(eyeLayout(42)).not.toEqual(eyeLayout(43));
    expect(eyeLayout(7).map((p) => p.side)).toEqual(['left', 'right', 'left', 'right', 'left', 'right']);
  });

  it('keeps every pair in its margin, its band and its blink range', () => {
    for (const p of eyeLayout(123)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThan(1);
      expect(p.y).toBeGreaterThanOrEqual(EYES_TOP);
      expect(p.y).toBeLessThanOrEqual(EYES_BOTTOM);
      expect(p.blinkS).toBeGreaterThanOrEqual(BLINK_MIN_S);
      expect(p.blinkS).toBeLessThanOrEqual(BLINK_MAX_S);
    }
    expect(eyeLayout(123)).toHaveLength(EYES_MAX);
  });
});

describe('textSeed', () => {
  it('is a stable whole number in range', () => {
    expect(textSeed('asdf')).toBe(textSeed('asdf'));
    expect(textSeed('asdf')).not.toBe(textSeed('asdg'));
    expect(Number.isInteger(textSeed(''))).toBe(true);
    expect(textSeed('x'.repeat(500))).toBeLessThanOrEqual(2 ** 31 - 1);
  });
});

describe('Eyes (render)', () => {
  it('draws one hidden pair per open count, with its place and blink as CSS variables', () => {
    const html = render(Eyes, { layout: eyeLayout(1), count: 3 });
    expect(html).toMatch(/^<div class="eyes" aria-hidden="true">/);
    expect(count(html, 'class="eye-pair')).toBe(3);
    expect(html).toContain('--blink:');
    expect(html).toContain('is-left');
    expect(html).toContain('is-right');
  });

  it('draws no pairs before the first opens', () => {
    expect(count(render(Eyes, { layout: eyeLayout(1), count: 0 }), 'eye-pair')).toBe(0);
  });
});

describe('Eyes CSS', () => {
  it('opens over at least 1 second, blinks no faster than every 10 seconds, and hides on narrow screens', () => {
    expect(css).toMatch(/animation: eyes-open 2\.5s/);
    expect(BLINK_MIN_S).toBeGreaterThanOrEqual(10);
    expect(css).toMatch(/@media \(max-width: 65rem\)\s*\{\s*\.eyes\s*\{\s*display: none;/);
    // Never inside the content column: the margin is what is left outside 52rem.
    expect(css).toContain('(100vw - 52rem) / 2');
  });
});

describe('Lesson eyes', () => {
  const spec = { kind: 'lesson' as const, stageId: 1, target: 'asdf jkl;', targetKeys: [] };
  it('has an empty eyes layer at the start of a Nightmare lesson, and none in Haunted', () => {
    const nightmare = render(Lesson, { spec, mode: 'nightmare', onFinish: noop, onLeave: noop });
    expect(nightmare).toContain('<div class="eyes" aria-hidden="true"></div>');
    const haunted = render(Lesson, { spec, mode: 'haunted', onFinish: noop, onLeave: noop });
    expect(haunted).not.toContain('eyes');
  });
});