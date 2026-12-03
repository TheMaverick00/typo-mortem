import type { Session, Snapshot } from '../engine';
import { formatAccuracy, formatWpm } from './format';

/** Shown for WPM and accuracy before the first keystroke. */
export const NOT_STARTED_MARK = '\u2013';

export type LiveStatValues =
  | { readonly started: false; readonly wpm: typeof NOT_STARTED_MARK; readonly accuracy: typeof NOT_STARTED_MARK }
  | { readonly started: true; readonly wpm: string; readonly accuracy: string };

/** True once the clock has started, which happens at the first keystroke. */
export function hasStarted(session: Session | null): boolean {
  return session !== null && session.clock.status !== 'unstarted';
}

/** The live WPM and accuracy text: a dash for both until the first keystroke, then the numbers. */
export function liveStatValues(started: boolean, snapshot: Snapshot | null): LiveStatValues {
  if (!started) return { started: false, wpm: NOT_STARTED_MARK, accuracy: NOT_STARTED_MARK };
  return {
    started: true,
    wpm: formatWpm(snapshot?.wpm ?? 0),
    accuracy: formatAccuracy(snapshot?.accuracy ?? 0),
  };
}
