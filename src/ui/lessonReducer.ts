import { applyEvent, createSession, type EngineEvent, type Session } from '../engine';

export type LessonState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'active' | 'ended'; readonly session: Session };

export type LessonAction =
  | { readonly type: 'start'; readonly target: string }
  | { readonly type: 'event'; readonly event: EngineEvent };

export const INITIAL_LESSON: LessonState = { phase: 'idle' };

/**
 * Holds the engine session. The session is never mutated: an event replaces it with the
 * value applyEvent returns. An event that changes nothing returns the same state object,
 * so React skips the re-render. Events outside an active lesson are ignored.
 * Throws if the target is invalid, which means a curriculum bug.
 */
export function lessonReducer(state: LessonState, action: LessonAction): LessonState {
  if (action.type === 'start') {
    const created = createSession(action.target);
    if (!created.ok) throw new Error(`Invalid lesson target: ${created.error}`);
    return { phase: 'active', session: created.session };
  }
  if (state.phase !== 'active') return state;
  const session = applyEvent(state.session, action.event);
  if (session === state.session) return state;
  return { phase: session.status === 'ended' ? 'ended' : 'active', session };
}
