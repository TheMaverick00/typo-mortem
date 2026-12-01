import { activeAt } from './clock';
import { errorTimeline } from './errorTimeline';
import { keyStats } from './keyStats';
import { accuracy, attempted, wpm } from './metrics';
import type { Result, Session } from './types';

/**
 * The final result of an ended session, or null while it is still active.
 * An abandoned session is simply dropped by the caller, so no result is ever computed for it.
 */
export function getResult(session: Session): Result | null {
  if (session.status !== 'ended') return null;
  // The clock is stopped at the final correct keystroke, so any timestamp reads the duration.
  const durationMs = activeAt(session.clock, session.lastCorrectTimestamp ?? 0);
  const errorCount = session.errorAtMs.filter((at) => at !== null).length;
  return {
    durationMs,
    wpm: wpm(session.cursor, durationMs),
    accuracy: accuracy(attempted(session.cursor, session.errorAtMs), errorCount),
    totalKeystrokes: session.totalKeystrokes,
    errorCount,
    keyStats: keyStats(session.target, session.errorAtMs, session.latencyMs),
    errorTimeline: errorTimeline(session.errorAtMs, durationMs),
  };
}
