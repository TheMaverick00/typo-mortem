import { classifyKey } from './classifyKey';
import { UNSTARTED, activeAt, mark, pause, resume, start, stop } from './clock';
import type { CreateResult, EngineEvent, FocusInput, KeyInput, Session } from './types';
import { readTimestamp } from './timestamp';
import { validateTarget } from './validateTarget';

/**
 * Starts a session for a target text: cursor 0, an unstarted clock and no keystrokes.
 * Empty or non-printable-ASCII text is returned as an error, and no session is created.
 */
export function createSession(target: string): CreateResult {
  const validation = validateTarget(target);
  if (!validation.ok) return validation;
  const empty: (number | null)[] = new Array<number | null>(target.length).fill(null);
  return {
    ok: true,
    session: {
      status: 'active',
      target,
      cursor: 0,
      blurred: false,
      clock: UNSTARTED,
      totalKeystrokes: 0,
      errorAtMs: empty,
      latencyMs: [...empty],
      lastCorrectActiveMs: null,
      lastCorrectTimestamp: null,
    },
  };
}

/**
 * Applies one event and returns the next state. Events are processed one at a time in the
 * order given. An event that does not apply, including one whose timestamp is not a finite
 * number, returns the same state unchanged.
 */
export function applyEvent(state: Session, event: EngineEvent): Session {
  if (state.status === 'ended') return state;
  const timestamp = readTimestamp(event.timestamp);
  if (timestamp === null) return state;
  return event.type === 'key'
    ? applyKey(state, { ...event, timestamp })
    : applyFocus(state, { ...event, timestamp });
}

/**
 * Blur pauses a running clock and focus resumes it. A blur while already blurred and a
 * focus while not blurred are ignored. A blur before the clock starts only marks the
 * window as blurred, so the clock stays unstarted.
 */
function applyFocus(state: Session, event: FocusInput): Session {
  if (event.type === 'blur') {
    if (state.blurred) return state;
    return { ...state, blurred: true, clock: pause(state.clock, event.timestamp) };
  }
  if (!state.blurred) return state;
  return { ...state, blurred: false, clock: resume(state.clock, event.timestamp) };
}

/**
 * Keys are ignored while blurred, or when classifyKey says so. The cursor check is a guard
 * only, because an ended session never reaches this function.
 * A correct or incorrect keystroke starts the clock if needed and counts toward total
 * keystrokes. A correct key records its latency sample and advances the cursor. The final
 * correct key also stops the clock and ends the session. An incorrect key records the
 * active time of the first error at the cursor position and leaves the cursor in place.
 */
function applyKey(state: Session, event: KeyInput): Session {
  if (state.blurred || state.cursor >= state.target.length) return state;
  const kind = classifyKey(event, state.target.charAt(state.cursor));
  if (kind === 'ignore') return state;

  const t = event.timestamp;
  const startedClock = start(state.clock, t);
  const now = activeAt(startedClock, t);
  const clock = mark(startedClock, t);
  const totalKeystrokes = state.totalKeystrokes + 1;

  if (kind === 'correct') {
    const latencyMs = [...state.latencyMs];
    latencyMs[state.cursor] = latencySample(state, now, t);
    const cursor = state.cursor + 1;
    const finished = cursor === state.target.length;
    return {
      ...state,
      status: finished ? 'ended' : 'active',
      clock: finished ? stop(clock, t) : clock,
      totalKeystrokes,
      cursor,
      latencyMs,
      lastCorrectActiveMs: now,
      lastCorrectTimestamp: t,
    };
  }
  if (state.errorAtMs[state.cursor] !== null) {
    return { ...state, clock, totalKeystrokes };
  }
  const errorAtMs = [...state.errorAtMs];
  errorAtMs[state.cursor] = now;
  return { ...state, clock, totalKeystrokes, errorAtMs };
}

/**
 * Active time since the previous correct keystroke, excluding paused time. Wrong keys in
 * between neither create a sample nor reset the measurement. There is no sample for the
 * first correct keystroke, and a timestamp that is not later than the previous correct
 * keystroke's gives 0. A sample is never negative.
 */
function latencySample(state: Session, now: number, timestamp: number): number | null {
  if (state.lastCorrectActiveMs === null || state.lastCorrectTimestamp === null) return null;
  if (timestamp <= state.lastCorrectTimestamp) return 0;
  return Math.max(0, now - state.lastCorrectActiveMs);
}
