# Design: typing-engine

## Overview

The engine is a set of pure functions in `src/engine`. A session is an immutable state value. The caller feeds events into `applyEvent(state, event)` and gets a new state back. Results and snapshots are computed from the state on demand.

The engine imports no React and no DOM APIs, and it has no runtime dependencies. It never reads the system clock (R9.2). Every timestamp comes from an input event or from the caller of `getSnapshot`, so the same inputs always give the same outputs and every test is deterministic.

## Input assumptions

The engine's behavioural guarantees assume non-decreasing timestamps, as produced by `performance.now()`. These cover durations, latencies, pause handling and snapshot readings.

For decreasing timestamps, the engine guarantees only that it never produces a negative, NaN or infinite value and never crashes. P1, P2, P13 and P14 check this with decreasing and random timestamps. Anything else may differ from the non-decreasing case, as the R8.4, P12 and P16 notes describe.

Timestamps are rounded to whole milliseconds before use, both from events and from `getSnapshot` (R14). Non-finite timestamps are ignored: such an event is skipped, and a snapshot returns the reading from the last processed event (R13). Targets are limited to 1000 characters (R15).

## Decisions on the open questions

These three answers were proposed in the requirements review and not overruled.

1. **Ended session, later timestamp:** the clock stops at the final correct keystroke. A snapshot of an ended session returns the final values for any timestamp.
2. **Timestamp earlier than the last event:** active time is clamped so it never decreases. This also gives R8.4 its "never negative" latency.
3. **Snapshot while blurred:** the clock is paused, so active time stops at the blur time.

## Modules

There is one module per responsibility, as structure.md requires.

| File | Responsibility | Requirements |
| --- | --- | --- |
| `types.ts` | Shared types only, no logic | All |
| `validateTarget.ts` | Reject empty or non-printable-ASCII target text | R1.2, R1.3 |
| `classifyKey.ts` | Decide whether a key event is ignored, correct or incorrect | R2.2, R3.3, R4 |
| `timestamp.ts` | Ignore non-finite timestamps and those with an absolute value above 1e10. Round the rest to whole milliseconds | R13, R14 |
| `clock.ts` | Start, pause, resume and stop the clock. Read active time with clamping | R1.5, R6, R7.2, R8.1 |
| `metrics.ts` | WPM, accuracy, attempted positions and rounding | R7, R12.2 to R12.4 |
| `keyStats.ts` | Per-key attempts, errors and mean latency | R10 |
| `errorTimeline.ts` | 5-second error buckets | R11 |
| `session.ts` | `createSession` and `applyEvent` (the state transitions) | R1 to R6, R8, R9.1 |
| `result.ts` | `getResult`, the final result of an ended session | R5.1, R5.2, R5.4 |
| `snapshot.ts` | `getSnapshot`, the live metrics | R12 |
| `index.ts` | Public exports | None |

## Types

The engine defines its own input types. It does not use `KeyboardEvent` or `FocusEvent`, so it needs no DOM types. The UI layer maps browser events to these types.

```ts
type KeyInput = {
  type: 'key';
  key: string;          // the browser's KeyboardEvent.key value, copied by the UI
  timestamp: number;    // ms, from the event
  repeat: boolean;
  isComposing: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
};
type FocusInput = { type: 'blur' | 'focus'; timestamp: number };
type EngineEvent = KeyInput | FocusInput;

type Clock =
  | { status: 'unstarted' }
  | { status: 'running'; accumulatedMs: number; runningSince: number; highWaterMs: number }
  | { status: 'paused'; accumulatedMs: number }
  | { status: 'stopped'; accumulatedMs: number };

type Session = {
  readonly status: 'active' | 'ended';
  readonly target: string;
  readonly cursor: number;
  readonly blurred: boolean;
  readonly clock: Clock;
  readonly totalKeystrokes: number;
  readonly errorAtMs: readonly (number | null)[];     // per position: active time of the first error
  readonly latencyMs: readonly (number | null)[];     // per position: latency sample of its correct keystroke
  readonly lastCorrectActiveMs: number | null;
  readonly lastCorrectTimestamp: number | null;      // event timestamp of the last correct keystroke (R8.4)
};

type CreateResult =
  | { ok: true; session: Session }
  | { ok: false; error: 'empty' | 'too-long' | 'invalid-character'; index?: number };

type KeyStat = { char: string; attempts: number; errors: number; meanLatencyMs: number | null };

type Result = {
  durationMs: number; wpm: number; accuracy: number;
  totalKeystrokes: number; errorCount: number;
  keyStats: readonly KeyStat[];          // in order of first appearance in the target
  errorTimeline: readonly number[];
};

type Snapshot = {
  cursor: number; errorCount: number; totalKeystrokes: number;
  attempted: number; activeMs: number; wpm: number; accuracy: number;
};
```

`createSession` returns a discriminated union instead of throwing, so callers must handle the error case (R1.2, R1.3). `index` is the position of the first invalid character.

## Behavior

### createSession(target)
- An empty target gives `{ ok: false, error: 'empty' }`.
- Any character outside U+0020 to U+007E gives `'invalid-character'`.
- Otherwise the session starts `active` with cursor 0, an `unstarted` clock, zero keystrokes and arrays of `null` (R1.1).

R1.4 is enforced by the API: key events can only be applied to an existing session.

### applyEvent(state, event)
Events are applied one at a time, in the order the caller passes them (R9.1). If an event is ignored, the same state object is returned unchanged.

**Blur and focus (R6):**
- A blur is ignored if `blurred` is already true. Otherwise it sets `blurred`, and a running clock pauses.
- A focus is ignored if `blurred` is false. Otherwise it clears `blurred`, and a paused clock resumes at the focus timestamp.
- A blur before the clock starts sets only `blurred`, so the clock stays unstarted (R6.2).

**Key event steps:**
1. If the session is `ended` (R5.3) or `blurred` (R6.4), ignore the event.
2. Classify the key with `classifyKey(event, expectedChar)`:
   - **Ignore** if `repeat`, `isComposing`, `ctrlKey`, `metaKey` or `altKey` is set, or if `key` is not exactly one character (R4.1). Backspace, Enter, Shift and similar keys are ignored by the length rule (R4.2, R4.3).
   - **Correct** if `key === expected`. The comparison is exact, so case matters and space is `" "` (R2.2).
   - **Incorrect** otherwise, including a single non-ASCII character (R3.3).
3. If the clock is unstarted, start it at this event's timestamp (R1.5).
4. Read `now`, the clamped active time, and add 1 to `totalKeystrokes` (R10.3).
5. For a correct key:
   - Record a latency sample of `now − lastCorrectActiveMs` at this position, or `null` for the first correct key (R8.1, R8.2). Clamping keeps the sample at 0 or above.
   - If the timestamp is not greater than `lastCorrectTimestamp`, record 0 instead (R8.4). Clamping alone would not give 0 when a wrong key with a later timestamp came in between. That difference only arises with decreasing timestamps. See [Input assumptions](#input-assumptions).
   - Set `lastCorrectActiveMs = now` and `lastCorrectTimestamp` to the event timestamp, and advance the cursor (R2.1).
   - If the cursor reaches the target length, stop the clock and set the status to `ended` (R5.1).
6. For an incorrect key, set `errorAtMs[cursor] = now` only if it is still `null` (R3.1, R3.2). The cursor and the latency state stay unchanged (R8.3).

"One character" means one code point (`[...key].length === 1`), so a single emoji counts as incorrect under R3.3 instead of being ignored.

### Clock (clock.ts)
- `activeAt(clock, t)` returns:
  - `accumulatedMs + max(0, t − runningSince)` while running, clamped to at least `highWaterMs`
  - `accumulatedMs` while paused or stopped
  - 0 while unstarted
- Each transition updates `highWaterMs`, so active time never decreases (decision 2).
- `lastReading(clock)` returns the active time as of the last processed event, without reading a new timestamp. `getSnapshot` uses it when its timestamp is rejected (R13.2). It returns:
  - 0 while unstarted
  - `highWaterMs` while running, which is the reading at the last keystroke or at the last resume
  - `accumulatedMs` while paused or stopped

### Metrics (metrics.ts)
- `attempted(cursor, errorAtMs)` is `cursor + (errorAtMs[cursor] !== null ? 1 : 0)`. At the end the cursor equals the target length, so attempted equals the target length (R7.3).
- `accuracy(attempted, errorCount)` is `round1((attempted − errorCount) / attempted × 100)`, or 0 if attempted is 0 (R7.3, R7.4). Here `round1(x) = Math.round(x × 10) / 10`.
- `wpm(correctChars, activeMs)` is `correctChars / 5 / (activeMs / 60000)`, or 0 if activeMs is 0 or less (R7.1, R7.5, R12.4). WPM is not rounded, because the requirements don't ask for it.
  - It is computed as `correctChars × 12000 / activeMs`, which is the same formula. This form avoids `0 / 0` when a tiny duration underflows.
  - A result that overflows to Infinity is capped at `Number.MAX_VALUE`. That only happens for durations far below a microsecond. Capping keeps WPM finite (P2) and keeps more characters from lowering WPM (P3).

### Results and snapshots
- `getResult(session)` returns `null` unless the session has ended. It never computes results for an abandoned session, so abandoning means the caller drops the session (R5.4). The result fields are:
  - `durationMs`: active time from the clock start to the final correct keystroke (R7.2).
  - `errorCount`: the number of non-null `errorAtMs` entries.
  - `keyStats`: for each distinct character, the attempts, the errors and the mean of its non-null latency samples, or `null` if it has none (R10.1, R10.2).
  - `errorTimeline`: `floor(durationMs / 5000) + 1` zeroed buckets. Each error adds 1 to bucket `floor(errorAtMs / 5000)` (R11). An error's time is never later than `durationMs`, so it always lands in range and the buckets sum to the error count.
- `getSnapshot(session, timestamp)` reads only from `session` and never returns a modified session (R12.5).
  - `activeMs` is `activeAt(clock, timestamp)`. That is 0 before the first keystroke and frozen while paused or ended (R12.3, decisions 1 and 3).
  - It uses the same `attempted`, `accuracy` and `wpm` functions as `getResult`, so a snapshot of an ended session equals the result (R12.6).

## Error handling
- Invalid target text is the only error, and `createSession` returns it as a value.
- `applyEvent` never throws. Events that don't apply are ignored and return the same state.
- Metric functions guard every division, so the engine never produces `NaN` or `Infinity`.

## Purity and determinism

These rules are enforced by checks that fail, not just by convention.

- **No DOM types:** `tsconfig.engine.json` type-checks `src/engine` with `lib: ["ES2022"]` and `types: []`. A reference to `window`, `document`, `KeyboardEvent` or `localStorage` fails typecheck. The `typecheck` script runs this config as well as the root one. The root `tsconfig.json` includes the DOM library, so it would not catch these.
  - Acceptance check for this change: `npm run typecheck`, `npm run build` and `npm test -- --run` all pass.
- **No React or DOM imports, no system clock:** a unit test, `tests/unit/engine/purity.test.ts`, loads every `src/engine` source file as text with Vite's `import.meta.glob` (`query: '?raw'`). It strips `//` and `/* */` comments first, so a comment that mentions `Date.now` does not fail the test. It then fails if any file imports `react` or `react-dom`, or uses `Date.now`, `new Date`, `performance.now` or `Math.random`. This needs no new dependency.
- **Deterministic tests:** tests build all timestamps themselves, either fixed or generated by fast-check. No test reads the clock. A failing property prints its fast-check seed and counterexample, so the failure can be replayed.

## Testing strategy

Unit tests go in `tests/unit/engine/` and property tests in `tests/properties/engine/`, as quality.md requires. Each pure function in the module table gets unit tests for its requirement lines and edge cases: empty text, non-ASCII text, a single-character text, zero duration, blur before start, a repeated blur or focus, and an earlier timestamp.

### Generators (`tests/properties/arbitraries.ts`)
All fast-check generators live in this one shared module, and every property test imports from it.
- **Target:** a string of printable ASCII (U+0020 to U+007E), 1 to 200 characters long.
- **Event sequence for a target:** for each target character, zero or more noise events followed by the correct key. Noise is a wrong single character (any character other than the expected one, including non-ASCII), an ignored event (repeat, Ctrl, Meta, Alt, composing, `Backspace`, `Enter`, `Shift`) or a blur/focus gap. Every blur is followed by its focus before the next correct key, so a full sequence always finishes the session.
- **Timestamps:** built from generated deltas. Most deltas are non-negative. A small share are negative, so clamping is exercised.
- **Prefixes:** any prefix of a sequence gives an unfinished session, so properties can be checked "at any point in a session".
- **Gap insertion:** a helper inserts a blur/focus pair with a given gap at a given index and shifts later timestamps by the gap. P12 uses it.

**Note on P12 and timestamp order:** P12 assumes non-decreasing timestamps and uses `allowDecreasing: false`. The real input comes from `performance.now()`, which is monotonic, so decreasing timestamps do not occur in practice. With decreasing timestamps, the clamping rule can make a gap change the duration. For example, a running clock that has read 200 ms followed by an earlier event reads 200 without a gap and 250 with one. The clamping rule stays unchanged. P13 and P16 still use decreasing timestamps, so clamping remains tested. See [Input assumptions](#input-assumptions).

**Note on P16 and ignored events:** only processed events (keystrokes, blur and focus) record a reading on the clock. Ignored events and snapshots record nothing, because `getSnapshot` must not change the session (R12.5). So with decreasing timestamps, a snapshot taken at an ignored event's later timestamp can read higher than the next processed event. Example: a keystroke at 19, an ignored key at 20 (a snapshot there reads 1), then a keystroke at 19 (reads 0). P16 therefore checks two things: snapshots of one state at increasing timestamps, and each processed event read at its own timestamp. With the real monotonic input this cannot happen. See [Input assumptions](#input-assumptions).
- **Runner:** a helper applies a sequence and returns every intermediate state.

### Correctness properties

Every property below is a fast-check property test. All are required, as quality.md says invariants get property tests, except P18, which is optional. P1 to P4 and P13 to P15 were specified in review. P5 to P12 and P16 to P18 come from the earlier draft.

| # | Property | How it is checked | Requirements | Status |
| --- | --- | --- | --- | --- |
| P1 | Accuracy is always between 0 and 100, at any point in a session and at the end | `getSnapshot` accuracy on every prefix state with generated timestamps, and `getResult` accuracy on finished sessions | R7.1, R7.3, R7.4, R12.1 | **Required** |
| P2 | WPM is finite and never negative for any duration above zero | `wpm(c, ms)` for any `c ≥ 0` and `ms > 0`, plus snapshot and result WPM on generated sessions | R7.1, R7.5, R12.2, R12.4 | **Required** |
| P3 | With fixed time, more correct characters never lower WPM | For any `ms > 0` and `a ≤ b`, `wpm(a, ms) ≤ wpm(b, ms)` | R7.1, R12.2 | **Required** |
| P4 | Missed positions never exceed target characters, and errors never exceed total keystrokes | On every prefix state: `errorCount ≤ target.length` and `errorCount ≤ totalKeystrokes` | R3.1, R3.2, R10.3 | **Required** |
| P5 | The cursor never decreases and never exceeds the target length | Compare consecutive prefix states | R2.1, R3.1 | Required |
| P6 | An ignored event leaves the session state deeply equal | Apply ignored events to any state and deep-equal the state before and after | R4, R5.3, R6.3, R6.4 | Required |
| P7 | `totalKeystrokes ≥ cursor + errorCount` | On every prefix state | R3, R10.3 | Required |
| P8 | Typing the target exactly ends with accuracy 100 and errorCount 0 | A sequence of only correct keys | R5.1, R7.3 | Required |
| P9 | The errorTimeline has `floor(durationMs / 5000) + 1` buckets | Finished sessions | R11.2, R11.3 | Required |
| P10 | Per-key attempts sum to the target length, and per-key errors sum to errorCount | Finished sessions | R10.1 | Required |
| P11 | A finished session has `length − 1` latency samples, and mean latency is `null` exactly when a character has none | Finished sessions | R8.2, R10.2 | Required |
| P12 | A blur/focus gap with no keys inside leaves the duration unchanged | The same keys with and without an inserted gap, generated with `allowDecreasing: false` (see the note under Generators) | R6.1, R8.1 | Required |
| P13 | Recorded latencies are never negative | Every non-null `latencyMs` entry on every prefix state, including sequences with decreasing timestamps | R8.1, R8.4 | **Required** |
| P14 | The errorTimeline buckets always sum to the error count | `sum(errorTimeline) === errorCount` on finished sessions | R11.1, R11.4 | **Required** |
| P15 | A snapshot taken at the session end timestamp equals the final result | `getSnapshot(ended, endTimestamp)` gives `activeMs`, `wpm` and `accuracy` equal to the result's `durationMs`, `wpm` and `accuracy` | R12.6 | **Required** |
| P16 | Snapshot active time never decreases as timestamps increase, even after an earlier event timestamp | Snapshots at increasing timestamps on generated states, and each processed event read at its own timestamp (see the P16 note under Generators) | R12.2, decision 2 | Required |
| P17 | A snapshot leaves the session unchanged | Deep-equal the session before and after `getSnapshot` | R12.5 | Required |
| P18 | The same events always give the same result | Run the same sequence twice and deep-equal the results | R9.1, R9.2 | Optional |
