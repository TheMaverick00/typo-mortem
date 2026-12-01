// Shared fast-check generators for the engine property tests.
// Every property test imports its generators from this module.
import fc from 'fast-check';
import type { Arbitrary } from 'fast-check';
import { applyEvent, createSession } from '../../src/engine/session';
import type { EngineEvent, FocusInput, KeyInput, Session } from '../../src/engine/types';

export const PRINTABLE_MIN = 0x20;
export const PRINTABLE_MAX = 0x7e;
export const MIN_TARGET_LENGTH = 1;
export const MAX_TARGET_LENGTH = 200;

// ---------------------------------------------------------------------------
// Characters and targets

/** One printable ASCII character (U+0020 to U+007E). */
export const printableCharArb: Arbitrary<string> = fc
  .integer({ min: PRINTABLE_MIN, max: PRINTABLE_MAX })
  .map((code) => String.fromCharCode(code));

/** Target text: printable ASCII, 1 to 200 characters. */
export const targetArb: Arbitrary<string> = fc
  .array(printableCharArb, { minLength: MIN_TARGET_LENGTH, maxLength: MAX_TARGET_LENGTH })
  .map((chars) => chars.join(''));

/** One code point: mostly printable ASCII, sometimes non-ASCII (BMP or astral, never a lone surrogate). */
const anyCharArb: Arbitrary<string> = fc.oneof(
  { weight: 3, arbitrary: printableCharArb },
  { weight: 1, arbitrary: fc.integer({ min: 0xa0, max: 0xd7ff }).map((c) => String.fromCodePoint(c)) },
  { weight: 1, arbitrary: fc.integer({ min: 0x10000, max: 0x10ffff }).map((c) => String.fromCodePoint(c)) },
);

/** One code point that is never equal to `expected`. */
export function wrongCharArb(expected: string): Arbitrary<string> {
  return anyCharArb.map((c) => (c === expected ? (expected === 'a' ? 'b' : 'a') : c));
}

// ---------------------------------------------------------------------------
// Metric inputs

/** A correct-character count, well beyond the longest target. */
export const correctCharsArb: Arbitrary<number> = fc.nat({ max: 100_000 });

/**
 * A duration above zero in milliseconds: mostly whole milliseconds up to an hour,
 * sometimes any positive double, down to the smallest one.
 */
export const positiveDurationMsArb: Arbitrary<number> = fc.oneof(
  { weight: 3, arbitrary: fc.integer({ min: 1, max: 3_600_000 }) },
  {
    weight: 1,
    arbitrary: fc.double({ min: Number.MIN_VALUE, max: 1e12, noNaN: true, noDefaultInfinity: true }),
  },
);

// ---------------------------------------------------------------------------
// Events

type UntimedKey = Omit<KeyInput, 'timestamp'>;
type UntimedFocus = Omit<FocusInput, 'timestamp'>;
type Untimed = UntimedKey | UntimedFocus;

/** What a generated event is meant to do. Used by the generator self-test. */
export type Role =
  | 'correct' // the expected key, no flags, window focused
  | 'wrong' // a single character that differs from the expected one, no flags, window focused
  | 'ignored' // a modifier flag is set, or the key value is not one character
  | 'blur'
  | 'focus'
  | 'while-blurred'; // a key that would count, sent while the window is blurred

export type PlannedEvent = { readonly role: Role; readonly event: EngineEvent };

type Step = { readonly role: Role; readonly untimed: Untimed };

const plainKey = (key: string): UntimedKey => ({
  type: 'key',
  key,
  repeat: false,
  isComposing: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
});

const IGNORE_FLAGS = ['repeat', 'isComposing', 'ctrlKey', 'metaKey', 'altKey'] as const;

/** Key values longer than one character. All are ignored by the engine. */
export const NAMED_KEYS = [
  'Backspace',
  'Enter',
  'Shift',
  'Tab',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
  'Escape',
  'ArrowLeft',
  'Dead',
  'F5',
] as const;

function ignoredStepArb(expected: string): Arbitrary<Step> {
  const flagged = fc
    .tuple(fc.oneof(fc.constant(expected), anyCharArb), fc.constantFrom(...IGNORE_FLAGS))
    .map(([key, flag]): Step => ({ role: 'ignored', untimed: { ...plainKey(key), [flag]: true } }));
  const named = fc
    .constantFrom(...NAMED_KEYS)
    .map((key): Step => ({ role: 'ignored', untimed: plainKey(key) }));
  return fc.oneof(flagged, named);
}

function wrongStepArb(expected: string): Arbitrary<Step> {
  return wrongCharArb(expected).map((key): Step => ({ role: 'wrong', untimed: plainKey(key) }));
}

/** blur, then 0 to 2 keys that would count if focused, then focus. */
function gapStepsArb(expected: string): Arbitrary<Step[]> {
  const blurredKey = fc
    .oneof(fc.constant(expected), wrongCharArb(expected))
    .map((key): Step => ({ role: 'while-blurred', untimed: plainKey(key) }));
  return fc.array(blurredKey, { maxLength: 2 }).map((keys) => [
    { role: 'blur', untimed: { type: 'blur' } },
    ...keys,
    { role: 'focus', untimed: { type: 'focus' } },
  ]);
}

/** Noise before one character, then the correct key for it. */
function charStepsArb(expected: string): Arbitrary<Step[]> {
  const noise = fc.oneof(
    { weight: 3, arbitrary: wrongStepArb(expected).map((s) => [s]) },
    { weight: 2, arbitrary: ignoredStepArb(expected).map((s) => [s]) },
    { weight: 1, arbitrary: gapStepsArb(expected) },
  );
  return fc
    .array(noise, { maxLength: 3 })
    .map((groups): Step[] => [...groups.flat(), { role: 'correct', untimed: plainKey(expected) }]);
}

// ---------------------------------------------------------------------------
// Timestamps

export type CaseOptions = {
  /** Allow a small share of negative timestamp deltas. Defaults to true. */
  readonly allowDecreasing?: boolean;
};

function deltaArb(allowDecreasing: boolean): Arbitrary<number> {
  const forward = fc.oneof(
    { weight: 8, arbitrary: fc.integer({ min: 0, max: 400 }) },
    { weight: 2, arbitrary: fc.integer({ min: 0, max: 8000 }) },
  );
  if (!allowDecreasing) return forward;
  return fc.oneof(
    { weight: 10, arbitrary: forward },
    { weight: 1, arbitrary: fc.integer({ min: -1000, max: -1 }) },
  );
}

const startArb = fc.integer({ min: 0, max: 1_000_000 });

// ---------------------------------------------------------------------------
// Cases

export type Case = { readonly target: string; readonly events: readonly EngineEvent[] };
export type PlannedCase = { readonly target: string; readonly planned: readonly PlannedEvent[] };
export type PrefixCase = Case & { readonly fullEvents: readonly EngineEvent[] };

/**
 * A target and a full event sequence for it, with the role of each event.
 * Applying the whole sequence always finishes the session on its last event.
 */
export function plannedCaseArb(options: CaseOptions = {}): Arbitrary<PlannedCase> {
  const allowDecreasing = options.allowDecreasing ?? true;
  return targetArb.chain((target) =>
    fc
      .tuple(startArb, fc.tuple(...[...target].map((ch) => charStepsArb(ch))))
      .chain(([start, perChar]) => {
        const steps = perChar.flat();
        return fc
          .array(deltaArb(allowDecreasing), { minLength: steps.length, maxLength: steps.length })
          .map((deltas): PlannedCase => {
            let t = start;
            const planned = steps.map((step, i): PlannedEvent => {
              t += deltas[i] ?? 0;
              return { role: step.role, event: { ...step.untimed, timestamp: t } };
            });
            return { target, planned };
          });
      }),
  );
}

/** A target typed exactly: one correct key per character and nothing else. */
export function perfectCaseArb(options: CaseOptions = {}): Arbitrary<Case> {
  const allowDecreasing = options.allowDecreasing ?? true;
  return targetArb.chain((target) =>
    fc
      .tuple(startArb, fc.array(deltaArb(allowDecreasing), { minLength: target.length, maxLength: target.length }))
      .map(([start, deltas]): Case => {
        let t = start;
        const events = [...target].map((ch, i): EngineEvent => {
          t += deltas[i] ?? 0;
          return { ...plainKey(ch), timestamp: t };
        });
        return { target, events };
      }),
  );
}

/** A target and a full event sequence that always finishes the session. */
export function caseArb(options: CaseOptions = {}): Arbitrary<Case> {
  return plannedCaseArb(options).map(({ target, planned }) => ({
    target,
    events: planned.map((p) => p.event),
  }));
}

/** A strict prefix of a full sequence, so the session is never finished. */
export function prefixCaseArb(options: CaseOptions = {}): Arbitrary<PrefixCase> {
  return caseArb(options).chain(({ target, events }) =>
    fc.integer({ min: 0, max: events.length - 1 }).map((n) => ({
      target,
      events: events.slice(0, n),
      fullEvents: events,
    })),
  );
}

// ---------------------------------------------------------------------------
// Gap insertion

/** Indices where a blur/focus pair can be inserted without landing inside an existing blur. */
export function gapInsertionPoints(events: readonly EngineEvent[]): number[] {
  const points: number[] = [];
  let blurred = false;
  for (let i = 0; i <= events.length; i++) {
    if (!blurred) points.push(i);
    const e = events[i];
    if (e?.type === 'blur') blurred = true;
    else if (e?.type === 'focus') blurred = false;
  }
  return points;
}

/**
 * Inserts a blur at `index` and a focus `gapMs` later, and shifts every later event by `gapMs`.
 * The blur takes the timestamp of the event before `index` (or of the first event if `index` is 0).
 */
export function insertGap(events: readonly EngineEvent[], index: number, gapMs: number): EngineEvent[] {
  if (!Number.isInteger(gapMs) || gapMs < 0) throw new RangeError(`gapMs must be a non-negative integer: ${gapMs}`);
  if (!gapInsertionPoints(events).includes(index)) {
    throw new RangeError(`index ${index} is not a valid gap insertion point`);
  }
  const anchor = index > 0 ? events[index - 1] : events[0];
  const blurAt = anchor?.timestamp ?? 0;
  const blur: FocusInput = { type: 'blur', timestamp: blurAt };
  const focus: FocusInput = { type: 'focus', timestamp: blurAt + gapMs };
  const shifted = events.slice(index).map((e): EngineEvent => ({ ...e, timestamp: e.timestamp + gapMs }));
  return [...events.slice(0, index), blur, focus, ...shifted];
}

/** A full case plus the same case with one blur/focus gap inserted. */
export function gappedCaseArb(
  options: CaseOptions = {},
): Arbitrary<Case & { readonly gapped: readonly EngineEvent[]; readonly index: number; readonly gapMs: number }> {
  return caseArb(options).chain((c) =>
    fc
      .tuple(fc.constantFrom(...gapInsertionPoints(c.events)), fc.integer({ min: 0, max: 60_000 }))
      .map(([index, gapMs]) => ({ ...c, index, gapMs, gapped: insertGap(c.events, index, gapMs) })),
  );
}

// ---------------------------------------------------------------------------
// Runner

/** Creates a session for a target the caller knows is valid. Throws otherwise. */
export function sessionFor(target: string): Session {
  const created = createSession(target);
  if (!created.ok) throw new Error(`invalid target in a property test: ${JSON.stringify(created)}`);
  return created.session;
}

/**
 * Applies `events` in order with applyEvent and returns every state:
 * the new session first, then the state after each event (length = events.length + 1).
 */
export function runStates(target: string, events: readonly EngineEvent[]): Session[] {
  const states: Session[] = [sessionFor(target)];
  for (const event of events) {
    const last = states[states.length - 1] as Session;
    states.push(applyEvent(last, event));
  }
  return states;
}

/** The state after applying every event. */
export function finalState(target: string, events: readonly EngineEvent[]): Session {
  return runStates(target, events).at(-1) as Session;
}

/** Number of positions with an error (missed positions). */
export function errorCount(state: Session): number {
  return state.errorAtMs.filter((at) => at !== null).length;
}

// ---------------------------------------------------------------------------
// States and single events

/** Any state reachable by applying a prefix (possibly all) of a generated sequence. */
export function stateArb(options: CaseOptions = {}): Arbitrary<Session> {
  return caseArb(options).chain(({ target, events }) =>
    fc.integer({ min: 0, max: events.length }).map((n) => finalState(target, events.slice(0, n))),
  );
}

/** A state that has ended: a full generated sequence applied. */
export function endedStateArb(options: CaseOptions = {}): Arbitrary<Session> {
  return caseArb(options).map(({ target, events }) => finalState(target, events));
}

/** Any timestamp, including ones earlier than anything a session has seen. */
export const timestampArb: Arbitrary<number> = fc.integer({ min: -1_000_000, max: 3_000_000 });

const withTimestamp = (untimed: UntimedKey, timestamp: number): KeyInput => ({ ...untimed, timestamp });

/** A key event the engine always ignores: a modifier flag is set, or the key value is not one character. */
export function ignoredKeyEventArb(expected: string): Arbitrary<KeyInput> {
  return fc
    .tuple(ignoredStepArb(expected), timestampArb)
    .map(([step, t]) => withTimestamp(step.untimed as UntimedKey, t));
}

/** A key event that would count if the window were focused: the expected key or a wrong character. */
export function countingKeyEventArb(expected: string): Arbitrary<KeyInput> {
  return fc
    .tuple(fc.oneof(fc.constant(expected), wrongCharArb(expected)), timestampArb)
    .map(([key, t]) => withTimestamp(plainKey(key), t));
}

/** Any single event: counting key, ignored key, blur or focus. */
export function anyEventArb(expected: string): Arbitrary<EngineEvent> {
  return fc.oneof(
    countingKeyEventArb(expected),
    ignoredKeyEventArb(expected),
    timestampArb.map((timestamp): EngineEvent => ({ type: 'blur', timestamp })),
    timestampArb.map((timestamp): EngineEvent => ({ type: 'focus', timestamp })),
  );
}

/** The character at the cursor, or 'a' past the end of the target. */
export function expectedChar(state: Session): string {
  return state.target.charAt(state.cursor) || 'a';
}
