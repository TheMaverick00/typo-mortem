import type { Session } from '../engine';

export type CharState = 'done' | 'current' | 'missed' | 'pending';

export type CharView = {
  readonly char: string;
  readonly state: CharState;
  /** True for a missed position, and for the current position once a wrong key was pressed there. */
  readonly hasError: boolean;
};

/**
 * One view per target character:
 * - before the cursor: done, or missed if the position has an error;
 * - at the cursor: current (only while the session is active);
 * - after the cursor: pending.
 */
export function charStates(session: Session): CharView[] {
  return [...session.target].map((char, i): CharView => {
    const hasError = (session.errorAtMs[i] ?? null) !== null;
    if (i < session.cursor) return { char, state: hasError ? 'missed' : 'done', hasError };
    if (i === session.cursor && session.status === 'active') return { char, state: 'current', hasError };
    return { char, state: 'pending', hasError: false };
  });
}
