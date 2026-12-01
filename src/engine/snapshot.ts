import { activeAt, lastReading } from './clock';
import { accuracy, attempted, wpm } from './metrics';
import { readTimestamp } from './timestamp';
import type { Session, Snapshot } from './types';

/**
 * Live metrics at a caller-supplied timestamp. Reads the session and never changes it.
 * - Before the first keystroke, active time, WPM and accuracy are 0.
 * - While blurred, active time is frozen at the blur.
 * - For an ended session, every timestamp gives the final values.
 * - A timestamp earlier than the last event never lowers active time.
 * - A timestamp that is not a finite number gives the reading from the last processed event.
 * It uses the same metric functions as getResult, so a snapshot of an ended session
 * matches the final result.
 */
export function getSnapshot(session: Session, timestamp: number): Snapshot {
  const t = readTimestamp(timestamp);
  const activeMs = t === null ? lastReading(session.clock) : activeAt(session.clock, t);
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
