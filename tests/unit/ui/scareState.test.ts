import { describe, expect, it } from 'vitest';
import {
  cooldownOver,
  initialScare,
  isDismissKey,
  pauseMs,
  SCARE_ANIMATION_MS,
  SCARE_AUTO_DISMISS_MS,
  SCARE_COOLDOWN_MS,
  scareReducer,
} from '../../../src/ui/scareState';

describe('scareState', () => {
  it('uses the scare-safety.md timings', () => {
    expect(SCARE_ANIMATION_MS).toBeLessThanOrEqual(1200);
    expect(SCARE_AUTO_DISMISS_MS).toBe(2500);
  });

  it('waits 30 seconds between scares', () => {
    expect(SCARE_COOLDOWN_MS).toBe(30_000);
    expect(cooldownOver(null, 0)).toBe(true);
    expect(cooldownOver(1_000, 30_999)).toBe(false);
    expect(cooldownOver(1_000, 31_000)).toBe(true);
  });

  it('never allows a scare early on a clock that runs backwards or is not finite', () => {
    expect(cooldownOver(5_000, 1_000)).toBe(false);
    expect(cooldownOver(5_000, Number.NaN)).toBe(false);
  });

  it('starts with the pause only for a failed case', () => {
    expect(initialScare(true)).toBe('pause');
    expect(initialScare(false)).toBe('none');
  });

  it('reveals the scare after the pause, or skips both on dismiss', () => {
    expect(scareReducer('pause', 'reveal')).toBe('showing');
    expect(scareReducer('pause', 'dismiss')).toBe('done');
    expect(scareReducer('pause', 'timeout')).toBe('pause');
    expect(scareReducer('showing', 'reveal')).toBe('showing');
  });

  it('picks an 800 to 1500 ms pause from the seed', () => {
    expect(pauseMs(0)).toBe(800);
    expect(pauseMs(700)).toBe(1500);
    expect(pauseMs(701)).toBe(800);
    expect(pauseMs(Number.NaN)).toBe(800);
  });

  it('ends on dismiss or timeout, and never restarts', () => {
    expect(scareReducer('showing', 'dismiss')).toBe('done');
    expect(scareReducer('showing', 'timeout')).toBe('done');
    expect(scareReducer('done', 'dismiss')).toBe('done');
    expect(scareReducer('none', 'timeout')).toBe('none');
  });

  it('dismisses on Esc and Enter, but not on a held key or other keys', () => {
    expect(isDismissKey('Escape', false)).toBe(true);
    expect(isDismissKey('Enter', false)).toBe(true);
    expect(isDismissKey('Enter', true)).toBe(false);
    expect(isDismissKey('a', false)).toBe(false);
    expect(isDismissKey(' ', false)).toBe(false);
  });
});

describe('lifting the dark after the scare', () => {
  it('fades the dim out over a few hundred ms instead of in one frame, resting clear', async () => {
    const { SCARE_FADE_OUT_MS } = await import('../../../src/ui/scareState');
    const css = (await import('../../../src/ui/scare.css?raw')).default;
    expect(SCARE_FADE_OUT_MS).toBeGreaterThanOrEqual(300);
    expect(SCARE_FADE_OUT_MS).toBeLessThanOrEqual(600);
    const rule = /\.scare-lift \{([^}]*)\}/.exec(css)![1]!;
    expect(rule).toContain('pointer-events: none;');
    expect(rule).toContain('opacity: 0;');
    expect(rule).toContain(`animation: scare-lift ${SCARE_FADE_OUT_MS}ms`);
  });
});