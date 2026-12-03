import { describe, expect, it } from 'vitest';
import {
  initialScare,
  isDismissKey,
  SCARE_ANIMATION_MS,
  SCARE_AUTO_DISMISS_MS,
  scareReducer,
} from '../../../src/ui/scareState';

describe('scareState', () => {
  it('uses the scare-safety.md timings', () => {
    expect(SCARE_ANIMATION_MS).toBeLessThanOrEqual(1200);
    expect(SCARE_AUTO_DISMISS_MS).toBe(2500);
  });

  it('starts showing only for a failed case', () => {
    expect(initialScare(true)).toBe('showing');
    expect(initialScare(false)).toBe('none');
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
