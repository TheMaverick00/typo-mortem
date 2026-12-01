import { activeAt } from './clock';
import { accuracy, attempted, wpm } from './metrics';
import type { Session, Snapshot } from './types';

/**
 * Live metrics at a caller-supplied timestamp. Reads the session and never changes it.
 * - Before the first keystroke, active time, WPM and accuracy are 0.
 * - While blurred, active time is frozen at the blur.
 * - For an ended session, every timestamp gives the final values.
 * - A timestamp earlier than the last event never lowers active time.
 * It uses the same metric functions as getResult, so a snapshot of an ended session
 * matches the final result.
 */
export function getSnapshot(session: Session, timestamp: number): Snapshot {
  const activeMs = activeAt(session.clock, timestamp);
  const errorCount = session.errorAtMs.filter((at) => at !== null).length;
  const attemptedPositions = attempted(session.cursor, session.errorAtMs);
  return {
    cursor: session.cursor,
    errorCount,
    totalKeystrokes: session.totalKeystrokes,
    attempted: attemptedPositions,
    activeMs,
    wpm: wpm(session.cursor, activeMs),
    accuracy: accuracy(attemptedPositions, errorCount),
  };
}
