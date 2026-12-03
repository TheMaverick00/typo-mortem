import type { LessonState } from './lessonReducer';

/**
 * True while a lesson is under way and the window has lost focus. The engine pauses the clock
 * on blur (or keeps it unstarted), so this is when the Coroner says it is waiting.
 */
export function isWaiting(state: LessonState): boolean {
  return state.phase === 'active' && state.session.blurred;
}
