import { describe, expect, it } from 'vitest';
import type { Snapshot } from '../../../src/engine';
import { LiveStats } from '../../../src/ui/LiveStats';
import { INITIAL_LESSON, lessonReducer } from '../../../src/ui/lessonReducer';
import { hasStarted, liveStatValues, NOT_STARTED_MARK } from '../../../src/ui/liveStatValues';
import { render, text } from './render';

const snapshot: Snapshot = {
  cursor: 3,
  errorCount: 1,
  totalKeystrokes: 4,
  attempted: 3,
  activeMs: 2000,
  wpm: 18.4,
  accuracy: 75,
};

const key = (k: string, timestamp: number) => ({
  type: 'event' as const,
  event: { type: 'key' as const, key: k, timestamp, repeat: false, isComposing: false, ctrlKey: false, metaKey: false, altKey: false },
});

describe('hasStarted', () => {
  it('is false with no session and before the first keystroke', () => {
    expect(hasStarted(null)).toBe(false);
    const fresh = lessonReducer(INITIAL_LESSON, { type: 'start', target: 'ab' });
    if (fresh.phase === 'idle') throw new Error('expected a session');
    expect(hasStarted(fresh.session)).toBe(false);
  });

  it('is true after the first keystroke, even a wrong one', () => {
    const fresh = lessonReducer(INITIAL_LESSON, { type: 'start', target: 'ab' });
    const typed = lessonReducer(fresh, key('x', 10));
    if (typed.phase === 'idle') throw new Error('expected a session');
    expect(hasStarted(typed.session)).toBe(true);
  });
});

describe('liveStatValues', () => {
  it('shows a dash for both before the start, whatever the snapshot says', () => {
    const dashes = { started: false, wpm: NOT_STARTED_MARK, accuracy: NOT_STARTED_MARK };
    expect(liveStatValues(false, null)).toEqual(dashes);
    expect(liveStatValues(false, snapshot)).toEqual(dashes);
    expect(NOT_STARTED_MARK).toBe('\u2013');
  });

  it('shows the formatted numbers once started', () => {
    expect(liveStatValues(true, snapshot)).toEqual({ started: true, wpm: '18', accuracy: '75.0%' });
  });

  it('shows zeros when started but no snapshot has been read yet', () => {
    expect(liveStatValues(true, null)).toEqual({ started: true, wpm: '0', accuracy: '0.0%' });
  });
});

describe('LiveStats (render)', () => {
  it('shows a hidden dash and reads "not started yet" before the first keystroke', () => {
    const html = render(LiveStats, { started: false, snapshot: null });
    expect(html).toContain('<dd><span aria-hidden="true">\u2013</span><span class="sr-only">not started yet</span></dd>');
    expect(text(html)).toBe('WPM \u2013 not started yet Accuracy \u2013 not started yet');
  });

  it('shows the numbers once started', () => {
    expect(text(render(LiveStats, { started: true, snapshot }))).toBe('WPM 18 Accuracy 75.0%');
  });
});
