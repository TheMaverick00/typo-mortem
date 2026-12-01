// Shared engine types. Types only, no logic.
// The engine defines its own input types so it needs no DOM types.
// The UI layer copies the fields it needs from browser events.

/** A key press, copied from a browser keydown event by the UI. */
export type KeyInput = {
  readonly type: 'key';
  /** The browser's KeyboardEvent.key value. */
  readonly key: string;
  /** Milliseconds, taken from the event. The engine never reads the clock. */
  readonly timestamp: number;
  readonly repeat: boolean;
  readonly isComposing: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
};

/** The window losing or regaining focus. */
export type FocusInput = {
  readonly type: 'blur' | 'focus';
  /** Milliseconds, taken from the event. */
  readonly timestamp: number;
};

export type EngineEvent = KeyInput | FocusInput;

/** The session clock. All times are milliseconds. */
export type Clock =
  | { readonly status: 'unstarted' }
  | {
      readonly status: 'running';
      /** Active time accumulated before the current running stretch. */
      readonly accumulatedMs: number;
      /** Event timestamp at which the current running stretch began. */
      readonly runningSince: number;
      /** Highest active time read so far. Active time never drops below it. */
      readonly highWaterMs: number;
    }
  | { readonly status: 'paused'; readonly accumulatedMs: number }
  | { readonly status: 'stopped'; readonly accumulatedMs: number };

export type Session = {
  readonly status: 'active' | 'ended';
  readonly target: string;
  /** Index of the next expected character. */
  readonly cursor: number;
  readonly blurred: boolean;
  readonly clock: Clock;
  /** Correct plus incorrect keystrokes. */
  readonly totalKeystrokes: number;
  /** Per position: active time of the first error there, or null if none. */
  readonly errorAtMs: readonly (number | null)[];
  /** Per position: latency sample of its correct keystroke, or null if none. */
  readonly latencyMs: readonly (number | null)[];
  /** Active time of the last correct keystroke, or null before the first. */
  readonly lastCorrectActiveMs: number | null;
  /** Event timestamp of the last correct keystroke, or null before the first. Used by R8.4. */
  readonly lastCorrectTimestamp: number | null;
};

export type TargetError =
  | { readonly ok: false; readonly error: 'empty' }
  | { readonly ok: false; readonly error: 'too-long' }
  | {
      readonly ok: false;
      readonly error: 'invalid-character';
      /** Index of the first invalid character. */
      readonly index: number;
    };

export type CreateResult = { readonly ok: true; readonly session: Session } | TargetError;

export type KeyStat = {
  readonly char: string;
  /** Number of target positions holding this character. */
  readonly attempts: number;
  /** Number of those positions that are errors. */
  readonly errors: number;
  /** Mean of the character's latency samples, or null if it has none. */
  readonly meanLatencyMs: number | null;
};

export type Result = {
  readonly durationMs: number;
  readonly wpm: number;
  readonly accuracy: number;
  readonly totalKeystrokes: number;
  readonly errorCount: number;
  /** One entry per distinct character, in order of first appearance in the target. */
  readonly keyStats: readonly KeyStat[];
  /** Errors per 5-second bucket of active time. */
  readonly errorTimeline: readonly number[];
};

export type Snapshot = {
  readonly cursor: number;
  readonly errorCount: number;
  readonly totalKeystrokes: number;
  readonly attempted: number;
  readonly activeMs: number;
  readonly wpm: number;
  readonly accuracy: number;
};
