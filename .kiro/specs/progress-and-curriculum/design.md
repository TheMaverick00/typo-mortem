# Design: progress-and-curriculum

## Overview

Two folders of pure functions. Every input is a plain value and every output is a new value. Nothing reads the clock and nothing is random without a seed.

- `src/curriculum` owns the course: stage data, the unlock rule, lesson generation and the progress model. It imports from `src/engine/index.ts` (types) and `src/coach/index.ts` (`generateDrill`, `mergeResult`, types).
- `src/storage` owns persistence: the storage adapter type, a localStorage adapter, the progress codec (encode, decode and validate), and `loadProgress` and `saveProgress`. It imports from `src/curriculum/index.ts` and type-only from the engine and coach indexes.

Data flow:

1. On start, the UI calls `loadProgress(adapter)` and gets `{ progress, notice }`.
2. The UI calls `generateLesson(stageId, seed)` for a lesson, or the coach's `generateDrill` for a prescription (next drill).
3. When a session (case) ends, the UI calls `recordResult(progress, result, { stageId, kind, finishedAt })` and then `saveProgress(adapter, next)`.
4. On reset, after its own confirmation dialog, the UI calls `resetProgress(progress)` and saves the result.

## Decisions

1. **Unlock rule reads the saved results (R3).** `nextUnlockedStage(unlockedStage, results)` looks at the last two lesson results of each stage. Drills are filtered out first, so a drill between two passing lessons neither counts nor breaks them up (R3.3). The function never lowers the stage (R3.5).
2. **No skipping (R3.6, approved in review).** Stage N's results unlock N+1 only when N is already unlocked. Stages are checked in order, so two passing stage-1 lessons unlock 2, and two passing stage-2 lessons then unlock 3 in the same call. Without this rule, hand-edited or stale data could open a stage the learner never reached.
3. **Drills feed the key history.** Both lessons and drills merge their key stats with `mergeResult`, because the coach needs every keystroke to find the cause of death (worst key). Only unlocking ignores drills.
4. **Lesson length and rotated targets (R4, approved in review).** The lesson length stays at `LESSON_LENGTH = 120`. The coach guarantees 3 occurrences of each target only when the length is at least 27 × targets. Stage 2 has 2 own keys (54), so it is covered. Stage 1 (8 own keys, 216) and stage 3 (10 own keys, 270) are not, so the coach covers targets in the given order until the length runs out. `generateLesson` therefore rotates the own keys left by `seed mod n` before passing them as targets, so a different key comes last for each seed. The coach does not change.
5. **Reset keeps settings (R6, approved in review).** `resetProgress(progress)` clears results, the unlocked stage and the key history, and keeps sound, mode and the first-run answer.
6. **Adapter results as values.** The adapter's `read` and `write` return result objects instead of throwing. The localStorage adapter catches every failure: `localStorage` missing, a `SecurityError` when it is read, and a `QuotaExceededError` on write. The storage logic also wraps every adapter call in try/catch, so an adapter that throws anyway gives `'unavailable'` (R5.7, R5.8).
7. **Whole-document validation.** The decoder accepts a stored document only if every field is valid. One bad field gives default progress with the notice `'corrupt'`. Salvaging the valid parts is more forgiving but harder to reason about and test. A stored document with more than 200 results is still accepted, and only the latest 200 are kept.
8. **The notice has a reason (approved in review).** `notice` is `null` or one of `'missing'`, `'corrupt'` and `'unavailable'`. The UI shows a message only for `'corrupt'` and `'unavailable'`, never for `'missing'`, which is a normal first visit (R5.11).
9. **No DOM lib in the adapter.** The localStorage adapter reads `globalThis.localStorage` through a minimal local type (`getItem` and `setItem`), so it compiles under the no-DOM typecheck like the rest of the folder.

## Modules

There is one module per responsibility, as structure.md requires.

| File | Responsibility | Requirements |
| --- | --- | --- |
| `src/curriculum/constants.ts` | `LESSON_LENGTH`, `PASSES_TO_UNLOCK`, `MAX_RESULTS` | R7.5 |
| `src/curriculum/stages.ts` | `STAGES`, `getStage`, `allowedKeys`, `lastStageId` | R1 |
| `src/curriculum/results.ts` | `SavedResult`, `toSavedResult` | R2 |
| `src/curriculum/unlock.ts` | `meetsThresholds`, `nextUnlockedStage` | R3 |
| `src/curriculum/lesson.ts` | `rotateTargets`, `generateLesson` | R4 |
| `src/curriculum/progress.ts` | `Progress`, `Settings`, `defaultProgress`, `recordResult`, `resetProgress` | R5.1, R5.2, R6 |
| `src/curriculum/homeRow.ts` | Existing hard-coded passage, still used by the current Lesson screen until Phase D. Unchanged. | None |
| `src/curriculum/index.ts` | Public exports | None |
| `src/storage/constants.ts` | `STORAGE_KEY` | R7.5 |
| `src/storage/adapter.ts` | `StorageAdapter` type and `createMemoryAdapter` | R5.3 |
| `src/storage/localStorageAdapter.ts` | `createLocalStorageAdapter` | R5.4 |
| `src/storage/codec.ts` | `encodeProgress`, `decodeProgress` (validation) | R5.6 |
| `src/storage/progressStore.ts` | `loadProgress`, `saveProgress` | R5.3, R5.5 to R5.10 |
| `src/storage/index.ts` | Public exports | None |

`createMemoryAdapter` lives in `src` because it is a plain in-memory adapter that tests and a future "storage unavailable" fallback can both use.

## Constants

```ts
// src/curriculum/constants.ts
export const LESSON_LENGTH = 120;
export const PASSES_TO_UNLOCK = 2;   // last two lesson results of a stage (R3.2)
export const MAX_RESULTS = 200;

// src/storage/constants.ts
export const STORAGE_KEY = 'typo-mortem:progress';
```

## Types

```ts
import type { KeyStat, Result } from '../engine';
import type { KeyHistory } from '../coach';

type Stage = {
  readonly id: number;
  readonly name: string;
  readonly ownKeys: readonly string[];
  readonly minAccuracy: number;   // percent, 0..100, compared with Result.accuracy
  readonly minWpm: number;
};

type ResultKind = 'lesson' | 'drill';

type SavedResult = {
  readonly stageId: number;
  readonly kind: ResultKind;
  readonly finishedAt: number;    // ms since the Unix epoch, from the caller
  readonly wpm: number;
  readonly accuracy: number;
  readonly errorCount: number;
  readonly durationMs: number;
  readonly keyStats: readonly KeyStat[];
  readonly errorTimeline: readonly number[];
};

type Mode = 'haunted' | 'nightmare';

type Settings = {
  readonly sound: boolean;
  readonly mode: Mode;
  readonly firstRunAnswered: boolean;
};

type Progress = {
  readonly schemaVersion: 1;
  readonly unlockedStage: number;
  readonly results: readonly SavedResult[];   // oldest first, at most MAX_RESULTS
  readonly keyHistory: KeyHistory;
  readonly settings: Settings;
};

type LessonResult =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly error: 'unknown-stage' | 'no-allowed-keys' | 'invalid-length' };

// src/storage
type ReadResult = { readonly ok: true; readonly value: string | null } | { readonly ok: false };
type WriteResult = { readonly ok: true } | { readonly ok: false };

type StorageAdapter = {
  readonly read: (key: string) => ReadResult;
  readonly write: (key: string, value: string) => WriteResult;
};

type LoadNotice = 'missing' | 'corrupt' | 'unavailable';
type LoadOutcome = { readonly progress: Progress; readonly notice: LoadNotice | null };
```

All lookups in records use `Object.hasOwn`, and decoded objects are rebuilt with `Object.fromEntries`, so keys such as `toString` and `__proto__` stay ordinary data.

## Behavior

### Stages (`stages.ts`)
- `STAGES` holds the three stages from R1, frozen, in id order.
- `getStage(id)` returns the stage or `undefined`.
- `allowedKeys(stage)` returns the own keys of every stage with an id up to and including this one, in course order, then `' '`, with duplicates removed (R1.2). Stage 1 gives `a s d f j k l ; ␣`. Stage 3 gives 20 keys plus space.
- `lastStageId()` returns the highest id.
- A unit test checks that ids are 1 to n in order and that no key is the own key of two stages (R1.3).

### toSavedResult(result, meta) (`results.ts`)
Copies `wpm`, `accuracy`, `errorCount`, `durationMs`, `keyStats` (each stat copied) and `errorTimeline` from the engine `Result`, and adds `stageId`, `kind` and `finishedAt` from `meta` (R2). `totalKeystrokes` is not kept.

### meetsThresholds(stage, r) and nextUnlockedStage(unlockedStage, results) (`unlock.ts`)
- `meetsThresholds` is `r.accuracy >= stage.minAccuracy && r.wpm >= stage.minWpm`. A NaN on either side gives false (R3.1).
- `nextUnlockedStage`:
  1. `u = clamp(floor(unlockedStage), 1, lastStageId())`. A non-finite input gives 1.
  2. Keep only results with `kind === 'lesson'` (R3.3).
  3. For each stage N from 1 to `lastStageId() − 1`, in order: if `N ≤ u` (R3.6) and stage N has at least two lesson results, and its last two both meet stage N's thresholds, set `u = max(u, N + 1)` (R3.2).
  4. Return `u`. It is never below the clamped input and never above the last stage (R3.5).

### generateLesson(stageId, seed) (`lesson.ts`)
- Unknown `stageId`: return `{ ok: false, error: 'unknown-stage' }`.
- Otherwise:
  1. `n = stage.ownKeys.length`. `k = Number.isFinite(seed) ? ((Math.trunc(seed) % n) + n) % n : 0` (R4.2).
  2. `targetKeys = [...ownKeys.slice(k), ...ownKeys.slice(0, k)]`, so seed 1 on stage 1 gives `s d f j k l ; a`.
  3. Return `generateDrill({ seed, allowedKeys: allowedKeys(stage), targetKeys, length: LESSON_LENGTH })` (R4.1). The coach guarantees allowed characters only, determinism and that it never throws (R4.3 to R4.5). The coach's own errors cannot occur for the built-in stages but are passed through for type safety.
- `rotateTargets(ownKeys, seed)` is a separate exported pure function, so the rotation has its own unit tests.

### Progress (`progress.ts`)
- `defaultProgress()` returns a new object: `{ schemaVersion: 1, unlockedStage: 1, results: [], keyHistory: {}, settings: { sound: true, mode: 'haunted', firstRunAnswered: false } }` (R5.1; sound became on by default with the nightmare-mode work).
- `recordResult(progress, result, meta)` (R5.2):
  1. `saved = toSavedResult(result, meta)`.
  2. `results = [...progress.results, saved].slice(-MAX_RESULTS)`.
  3. `keyHistory = mergeResult(progress.keyHistory, result)`, for lessons and drills alike (decision 3).
  4. `unlockedStage = nextUnlockedStage(progress.unlockedStage, results)`.
  5. Return a new progress with the same settings. The input is never mutated.
- `resetProgress(progress)` returns `{ ...defaultProgress(), settings: { ...progress.settings } }` (R6, decision 5).

### Adapters (`adapter.ts`, `localStorageAdapter.ts`)
- `createMemoryAdapter(initial?)` keeps a `Map<string, string>`. `read` returns `{ ok: true, value }` (null when absent) and `write` stores the value.
- `createLocalStorageAdapter()`:
  - `read(key)`: inside try/catch, get `globalThis.localStorage`. If it is missing, return `{ ok: false }`. Otherwise return `{ ok: true, value: storage.getItem(key) }`. Any thrown error gives `{ ok: false }`.
  - `write(key, value)`: the same, with `storage.setItem(key, value)`.
  - The `localStorage` property is read inside the try block, because some browsers throw a `SecurityError` on the read itself when storage is blocked.

### Codec (`codec.ts`)
- `encodeProgress(progress)` returns `JSON.stringify(progress)`.
- `decodeProgress(text)` returns `{ ok: true, progress }` or `{ ok: false }` and never throws:
  1. `JSON.parse` inside try/catch.
  2. The top level is a plain object with `schemaVersion === 1`.
  3. `unlockedStage` is an integer from 1 to `lastStageId()`.
  4. `results` is an array. Each entry has a known `stageId`, a `kind` of `'lesson'` or `'drill'`, and finite, non-negative `finishedAt`, `wpm`, `durationMs` and `errorCount`. `accuracy` is finite and from 0 to 100. `keyStats` is an array of objects with a string `char`, whole non-negative `attempts`, whole `errors` from 0 to `attempts`, and a `meanLatencyMs` that is null or finite and non-negative. `errorTimeline` is an array of whole non-negative numbers. Only the latest `MAX_RESULTS` entries are kept (decision 7).
  5. `keyHistory` is a plain object whose values have finite, non-negative `attempts`, `errors`, `latencySumMs` and `latencySamples`.
  6. `settings` has boolean `sound` and `firstRunAnswered` and a `mode` of `'haunted'` or `'nightmare'`.
  7. The decoded value is rebuilt field by field from the checked parts, so unknown extra fields are dropped and prototypes are never copied.

### loadProgress(adapter) and saveProgress(adapter, progress) (`progressStore.ts`)
- `loadProgress`:
  - Call `adapter.read(STORAGE_KEY)` inside try/catch. A throw or `{ ok: false }` gives `{ progress: defaultProgress(), notice: 'unavailable' }` (R5.7).
  - `value === null` gives `{ progress: defaultProgress(), notice: 'missing' }` (R5.5).
  - `decodeProgress` failing gives `{ progress: defaultProgress(), notice: 'corrupt' }` (R5.6).
  - Otherwise `{ progress, notice: null }`.
- `saveProgress` calls `adapter.write(STORAGE_KEY, encodeProgress(progress))` inside try/catch and returns `{ ok: true }` or `{ ok: false }` (R5.9). `JSON.stringify` cannot throw on a valid progress, but it is inside the same try block.

## Error handling
- `generateLesson`, `loadProgress`, `saveProgress` and `decodeProgress` return failures as values and never throw.
- `nextUnlockedStage` and `recordResult` never throw. Non-finite numbers fail `meetsThresholds`, and `mergeResult` already ignores bad key stats.

## Purity and boundaries (R7)
- **No DOM types:** `tsconfig.engine.json` gets `"include": ["src/engine", "src/coach", "src/curriculum", "src/storage"]`. The localStorage adapter compiles there because of decision 9.
- **Source scan:** `tests/unit/purity.test.ts` also globs `/src/curriculum/**/*.ts` and `/src/storage/**/*.ts` and runs the existing forbidden-pattern rules on them. New rules for these two folders:
  - Fail any import from `../engine/` or `../coach/` other than the index.
  - In `src/storage`, fail any import from `../curriculum/` other than the index.
  - Fail any mention of `localStorage` outside `src/storage/localStorageAdapter.ts` (R7.4).
  - Fixtures check that each new rule flags a bad line and allows a good one.
- **Determinism:** `finishedAt` and seeds come from the caller. No test reads the clock.

## Testing strategy

Unit tests go in `tests/unit/curriculum/` and `tests/unit/storage/`, and property tests in `tests/properties/curriculum/` and `tests/properties/storage/`, one file per property. Shared generators live in `tests/properties/curriculum/arbitraries.ts`, and the storage property tests import from it:

- **Engine result:** a coach-style `Result` (reusing the key stat generator from `tests/properties/coach/arbitraries.ts`) with `wpm` 0 to 150, `accuracy` 0 to 100 and a whole `durationMs`. Values never include `-0` or NaN, so JSON round trips are exact.
- **Saved result:** a stage id from `STAGES`, a kind, a whole `finishedAt` and the result fields above. A share of results sits exactly on, just above and just below each stage's thresholds.
- **Progress:** `unlockedStage` 1 to 3, 0 to 210 saved results trimmed to the latest 200, a key history from `historyArb`, and any settings.
- **Corrupt input:** arbitrary strings, arbitrary JSON values from `fc.jsonValue()`, and valid encoded progress with one field replaced by a wrong-typed value.

The localStorage adapter is unit-tested with `vi.stubGlobal` for a working store, a missing `localStorage`, a getter that throws, and a `setItem` that throws.

### Correctness properties

| # | Property | How it is checked | Requirements | Status |
| --- | --- | --- | --- | --- |
| P1 | Saving then loading returns equal progress with no notice | Generated progress through `createMemoryAdapter` | R5.10 | **Required** |
| P2 | Loading any random or corrupt input never throws and always returns valid progress. Input that does not decode gives default progress and a notice. | Corrupt inputs in a memory adapter, plus adapters that throw or return `{ ok: false }`. The returned progress must decode after encoding. | R5.5 to R5.8 | **Required** |
| P3 | A stage never unlocks when accuracy or WPM is below its threshold | For any results and start stage, every stage newly unlocked by `nextUnlockedStage` has a previous stage whose last two lessons both meet its thresholds. Also, recording a lesson below either threshold for the unlocked stage N leaves N unchanged. | R3.1, R3.2, R3.4 | **Required** |
| P4 | Drill results never unlock a stage | `nextUnlockedStage(u, results)` equals `nextUnlockedStage(u, lessonsOnly)`, and `recordResult` with a drill keeps `unlockedStage` | R3.3 | **Required** |
| P5 | A lesson only uses the stage's allowed characters | Every stage and integer seed: ok, only allowed characters, at most 120 characters, and accepted by `createSession` | R4.1, R4.3, R4.4 | **Required** |
| P6 | `recordResult` keeps at most 200 results, ends with the new one, and keeps the rest in order | Generated progress and results | R5.2 | Optional |

## Review answers
1. **First-visit notice.** The UI shows a notice only for `'corrupt'` and `'unavailable'`, never for `'missing'` (decision 8, R5.11).
2. **No skipping.** R3.6 stays (decision 2).
3. **Lesson coverage.** Lessons stay at 120 characters, and `generateLesson` rotates the targets by `seed mod n`. The coach does not change (decision 4, R4.2, R4.6).
4. **Reset scope.** `resetProgress` keeps settings and clears results, the unlocked stage and the key history (decision 5, R6).
5. **Current Lesson screen.** `HOME_ROW_PASSAGE` stays for now. Phase D switches the Lesson screen to `generateLesson`.
