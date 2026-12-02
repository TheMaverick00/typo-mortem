import { useEffect, type Dispatch } from 'react';
import type { LessonAction } from './lessonReducer';
import { shouldPreventDefault } from './shouldPreventDefault';
import { toKeyInput } from './toKeyInput';

/**
 * While `active`, forwards window keydown, blur and focus to the reducer as engine events.
 * Every timestamp comes from performance.now(). Listeners are removed when the lesson ends.
 */
export function useLessonInput(active: boolean, dispatch: Dispatch<LessonAction>): void {
  useEffect(() => {
    if (!active) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const timestamp = performance.now();
      if (shouldPreventDefault(e)) e.preventDefault();
      dispatch({ type: 'event', event: toKeyInput(e, timestamp) });
    };
    const onBlur = () => dispatch({ type: 'event', event: { type: 'blur', timestamp: performance.now() } });
    const onFocus = () => dispatch({ type: 'event', event: { type: 'focus', timestamp: performance.now() } });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [active, dispatch]);
}
