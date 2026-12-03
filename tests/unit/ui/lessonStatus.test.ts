import { describe, expect, it } from 'vitest';
import { INITIAL_LESSON, lessonReducer, type LessonState } from '../../../src/ui/lessonReducer';
import { isWaiting } from '../../../src/ui/lessonStatus';

const start = (target: string) => lessonReducer(INITIAL_LESSON, { type: 'start', target });
const on = (state: LessonState, type: 'blur' | 'focus', timestamp: number) =>
  lessonReducer(state, { type: 'event', event: { type, timestamp } });

describe('isWaiting', () => {
  it('is false before a lesson starts and while it has focus', () => {
    expect(isWaiting(INITIAL_LESSON)).toBe(false);
    expect(isWaiting(start('ab'))).toBe(false);
  });

  it('is true after a blur, even before the first keystroke', () => {
    expect(isWaiting(on(start('ab'), 'blur', 10))).toBe(true);
  });

  it('is false again after focus returns', () => {
    expect(isWaiting(on(on(start('ab'), 'blur', 10), 'focus', 20))).toBe(false);
  });

  it('is false once the lesson has ended', () => {
    const typed = lessonReducer(start('a'), {
      type: 'event',
      event: {
        type: 'key',
        key: 'a',
        timestamp: 5,
        repeat: false,
        isComposing: false,
        ctrlKey: false,
        metaKey: false,
        altKey: false,
      },
    });
    expect(typed.phase).toBe('ended');
    expect(isWaiting(typed)).toBe(false);
  });
});
