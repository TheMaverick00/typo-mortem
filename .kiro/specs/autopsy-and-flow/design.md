# Design: autopsy-and-flow

## Overview

Two layers.

- `src/coach/autopsy.ts` holds the pure calculations: time of death (worst 5 seconds), cause of death (weakest key), prognosis (trend), the prescription (next drill), the 3 weakest keys, and `buildAutopsy`, which combines them into one report. It reuses `weaknessScores`, `pickTargets`, `mergeResult` and `generateDrill` from the same folder, and reads only types from `src/engine/index.ts`.
- `src/ui` holds the screens and a pure app reducer. Every side effect (reading the clock, drawing a seed, saving) happens in `App.tsx` and enters the reducer as action data, so the flow logic is unit-testable without a browser.

Data flow for one loop:

1. On start, `App` calls `loadProgress(createLocalStorageAdapter())`. The first screen is the first-run question if `firstRunAnswered` is false, otherwise the Morgue (home).
2. Start lesson: `App` draws a seed and dispatches `start-lesson`. The reducer calls `generateLesson(stageId, seed)` and switches to the case screen.
3. The case ends: `Lesson` calls `onFinish(getResult(session))` once. `App` dispatches `case-ended` with the result, `Date.now()` and a new prescription seed. The reducer calls `recordResult`, then `buildAutopsy` with the new progress, and switches to the Autopsy screen. Because the progress changed, `App` calls `saveProgress` once.
4. Start prescribed drill: the reducer starts a case on the stored prescription text, with `kind: 'drill'`.

## Decisions

1. **Cause of death reuses the coach's scoring (R5.3).** `causeOfDeath(result)` merges the result into an empty history, scores it with `weaknessScores`, and takes the first key from `pickTargets(scores, history, chars)`, where `chars` are the result's key-stat characters. This gives the same formula and tie-breaks as the prescription, and `pickTargets` already excludes space. If space is the only key, it is returned. Key stats come from the target, so the answer is always a target character (R10.2).
2. **Time of death (R5.2).** The slice with the highest error count wins, the earliest on a tie. Counts that are not finite and positive count as 0. If no slice has an error, the result is `null` and the UI says "No deaths recorded". The time range is `[5000i, min(5000(i+1), durationMs))`, so the last, partial slice does not run past the end of the case. If `durationMs` is not above the slice start, the end is `5000(i+1)`.
3. **Prognosis (R5.6, approved in review).** It uses the saved results after this case is recorded, lesson results only. Drills are usually slower and would make the trend read as slipping. Each `TrendPoint` carries its `kind`, and `prognosis` drops drills itself, so the rule lives in the tested pure function. Results with a non-finite WPM or accuracy are skipped. With fewer than 3 usable results the status is `'not-enough-data'`. Otherwise the last 5 are fitted with a least-squares line per metric, and the change is the slope × (n − 1), the fitted change across the window. That is steadier than last minus first. WPM moves when its change is at least 1 WPM; accuracy moves when its change is at least 2 points. The trend is `'improving'` (something up, nothing down), `'slipping'` (something down, nothing up), `'mixed'` (both) or `'steady'` (neither).
4. **Prescription scope (R5.5, approved in review).** Targets come from `pickTargets(weaknessScores(history), history, allowedKeys)`, where `history` is the long-term key history after this case and `allowedKeys` are those of the case's stage. A drill after a stage 1 lesson therefore stays on stage 1 keys, even if the case unlocked stage 2. The drill length is `PRESCRIPTION_LENGTH = 120`. This is at least 27 × 3, so the coach places each target at least 3 times.
5. **The prescription is stored with the report, in memory (R5.5, R7).** The report keeps `{ seed, targetKeys, text }`. Start prescribed drill uses that text directly and never regenerates it. The report is not saved to progress, so the progress schema and codec do not change. A reload or a reset drops it, and the next case builds a new one.
6. **Weakest keys for the heatmap (R6.3).** `weakestKeys(history)` is `pickTargets(scores, history, scoredKeys)`. Every scored key has attempts, so no unattempted fill keys appear, and space is left out as it is from prescriptions.
7. **The heatmap reads the long-term history (R6.1).** It shows the same weakness the prescription uses. `toWeaknessMap(scores)` in `src/ui/weakness.ts` maps each character to its key id with `keyFor`, so an upper-case character lands on its key. When two characters share a key, the higher score is kept. A key id missing from the map has no data (R6.3, approved in review): `VirtualKeyboard` shows a dash ("–") with no glow, and its accessible name ends with "no data". `weaknessLevel` keeps returning 0 for a missing id; the new `hasWeakness(map, id)` tells the two cases apart. A finite score of 0 still shows "0".
8. **Pure reducer, injected save.** `appReducer(state, action)` is pure. `runAction(state, action, save)` applies it and, only when `progress` changed, calls `save(progress)` once and stores the outcome in `saveFailed`. `App` calls `runAction` from event handlers, not inside a React reducer, because React calls reducers twice in development and that would save twice. A `case-ended` action outside the case screen is ignored, so a case is recorded exactly once (R4.4).
9. **Lessons start on mount.** The case screen creates the session when it mounts. The engine clock starts at the first keystroke, so a second Start button adds nothing. The Enter or Space that pressed Start lesson cannot leak into the case, because the key listener is attached after the screen renders.
10. **Settings are stored only.** Sound and mode are saved now. The opt-in scare that reads them belongs to a later spec, under scare-safety.md. (Built later: see the nightmare-mode spec.)
11. **No new dependencies.** Component tests render with `renderToStaticMarkup` from `react-dom/server`, which is already installed, inside `.test.ts` files using `createElement`. Clicks, focus moves and the dialog are covered by a manual checklist in the last task.
12. **`HOME_ROW_PASSAGE` stays in the curriculum.** The UI stops importing it (R3.3). Removing the export would change the curriculum and its index test, which this spec does not need.
13. **Start lesson on every unlocked stage (R2.4, approved in review).** `start-lesson` is accepted for any stage id from 1 to `unlockedStage`.
14. **Leave case (R4.5, approved in review).** The case screen has a Leave case button. It dispatches `leave-case`, which returns to the Morgue. Nothing is recorded or saved, because progress does not change. The button is reachable with Tab, which the lesson input lets through. Enter activates it, and the engine ignores Enter. Space is blocked during a case so that it can be typed, so Space does not activate the button.

## Modules

| File | Responsibility | Requirements |
| --- | --- | --- |
| `src/coach/constants.ts` | Adds `SLICE_MS`, `PROGNOSIS_WINDOW`, `PROGNOSIS_MIN_RESULTS`, `PROGNOSIS_WPM_STEP`, `PROGNOSIS_ACCURACY_STEP`, `PRESCRIPTION_LENGTH` | R9.6 |
| `src/coach/autopsy.ts` | `timeOfDeath`, `causeOfDeath`, `prognosis`, `weakestKeys`, `prescribe`, `buildAutopsy` | R5, R6.3, R10 |
| `src/coach/index.ts` | Adds `buildAutopsy` and the autopsy types | None |
| `src/ui/seed.ts` | `freshSeed(random = Math.random)` | R3.2 |
| `src/ui/stageCards.ts` | `stageCards(unlockedStage)`: status and requirement text per stage | R2.2, R2.3 |
| `src/ui/notices.ts` | Text for the load, save and lesson-error notices | R1.2, R3.4, R4.3 |
| `src/ui/autopsyText.ts` | Text for each Autopsy section and the Coroner's line | R5 |
| `src/ui/caseText.ts` | The case screen's heading and intro line | R3.5 |
| `src/ui/modeText.ts` | Haunted and Nightmare names and descriptions, shared by FirstRun and Settings | R8.1, R8.5 |
| `src/ui/keyboardLayout.ts` | Adds `keyName(char)`: "F", "Semicolon", "Space" | R5.3, R6.4 |
| `src/ui/weakness.ts` | Adds `toWeaknessMap(scores)` and `hasWeakness(map, id)` | R6.1, R6.3 |
| `src/ui/VirtualKeyboard.tsx` | Changed: a key with no data shows a dash and "no data" | R6.3 |
| `src/ui/appReducer.ts` | `AppState`, `AppAction`, `initialState`, `appReducer`, `runAction` | R1, R3, R4, R7, R8 |
| `src/ui/useFocusHeading.ts` | Moves focus to a heading ref on mount | R5.8, R9.4 |
| `src/ui/Notice.tsx` | A dismissible or plain notice | R1.2, R3.4, R4.3 |
| `src/ui/ToeTag.tsx` | One stage card | R2 |
| `src/ui/Morgue.tsx` | Home: notices, toe tags, Settings button | R1.2, R2 |
| `src/ui/FirstRun.tsx` | The Haunted or Nightmare question | R8.5 |
| `src/ui/Lesson.tsx` | Changed: takes a case, `onFinish` and `onLeave`; no Start button, no results panel; adds Leave case | R3.5, R4 |
| `src/ui/Heatmap.tsx` | `VirtualKeyboard` with weakness, plus the hidden list of the 3 weakest keys | R6 |
| `src/ui/Autopsy.tsx` | The Autopsy screen | R5, R7 |
| `src/ui/Settings.tsx` | Sound, mode and Reset my data | R8.1 to R8.4 |
| `src/ui/ResetDialog.tsx` | The confirmation dialog, using native `<dialog>` with `showModal()` | R8.3, R8.4 |
| `src/ui/App.tsx` | Owns state, performs side effects, picks the screen | R1, R4, R9.4 |
| `src/ui/app.css`, `src/ui/autopsy.css` | Styles from the design tokens | R5.9, R9 |
| `src/ui/index.ts` | Adds `App` | None |
| `src/main.tsx` | Renders `App` | None |
| `src/ui/ResultsPanel.tsx` | Deleted; the Autopsy screen replaces it | None |

## Constants

```ts
// src/coach/constants.ts (added)
/** Width of one error-timeline slice. Equals the engine's bucket width. */
export const SLICE_MS = 5000;
/** Prognosis (trend) uses at most this many of the latest results... */
export const PROGNOSIS_WINDOW = 5;
/** ...and needs at least this many. */
export const PROGNOSIS_MIN_RESULTS = 3;
/** Fitted change that counts as movement: WPM and accuracy points. */
export const PROGNOSIS_WPM_STEP = 1;
export const PROGNOSIS_ACCURACY_STEP = 2;
/** Prescription (next drill) length. At least 27 × TARGET_COUNT, so every target appears 3 times. */
export const PRESCRIPTION_LENGTH = 120;
```

The engine does not export its bucket width, so a unit test checks that `SLICE_MS` matches the engine's timeline (a 9999 ms case has 2 slices, a 10000 ms case has 3).

## Types

```ts
// src/coach/autopsy.ts
export type TimeOfDeath = {
  readonly index: number;      // 0 to errorTimeline.length - 1
  readonly startMs: number;
  readonly endMs: number;
  readonly errors: number;     // above 0
};

/** Any value with these fields, such as a curriculum SavedResult. The coach does not import the curriculum. */
export type TrendPoint = { readonly kind: 'lesson' | 'drill'; readonly wpm: number; readonly accuracy: number };

export type Trend = 'improving' | 'steady' | 'slipping' | 'mixed';
export type Prognosis =
  | { readonly status: 'not-enough-data'; readonly have: number; readonly need: number }
  | {
      readonly status: 'ready';
      readonly cases: number;          // 3 to 5
      readonly wpmChange: number;
      readonly accuracyChange: number;
      readonly trend: Trend;
    };

export type Prescription =
  | { readonly ok: true; readonly seed: number; readonly targetKeys: readonly string[]; readonly text: string }
  | { readonly ok: false; readonly error: 'no-allowed-keys' | 'invalid-length' };

export type CauseOfDeath = {
  readonly char: string;
  readonly errors: number;
  readonly attempts: number;
  readonly meanLatencyMs: number | null;     // this key, this case
  readonly typicalLatencyMs: number | null;  // median of the case's usable key means
};

export type AutopsyInput = {
  readonly result: Result;                    // this case
  readonly history: KeyHistory;               // long-term, after this case
  readonly recent: readonly TrendPoint[];     // saved results, oldest first, after this case; drills are dropped
  readonly allowedKeys: readonly string[];    // of the case's stage
  readonly seed: number;                      // prescription seed
};

export type AutopsyReport = {
  readonly timeOfDeath: TimeOfDeath | null;
  readonly causeOfDeath: CauseOfDeath | null; // null only for a result with no key stats
  readonly vitals: { readonly wpm: number; readonly accuracy: number; readonly errorCount: number; readonly durationMs: number };
  readonly prognosis: Prognosis;
  readonly prescription: Prescription;
  readonly heatmap: WeaknessScores;           // weaknessScores(history)
  readonly weakestKeys: readonly string[];    // up to 3
};
```

```ts
// src/ui/appReducer.ts
export type CaseSpec = {
  readonly kind: ResultKind;            // 'lesson' | 'drill'
  readonly stageId: number;
  readonly target: string;
};

export type AutopsyView = {
  readonly report: AutopsyReport;
  readonly stageId: number;
  readonly kind: ResultKind;
  readonly unlocked: Stage | null;      // the stage this case unlocked, if any
};

export type Screen =
  | { readonly name: 'first-run' }
  | { readonly name: 'morgue' }
  | { readonly name: 'settings' }
  | { readonly name: 'case'; readonly spec: CaseSpec }
  | { readonly name: 'autopsy'; readonly view: AutopsyView };

export type AppState = {
  readonly progress: Progress;
  readonly screen: Screen;
  readonly loadNotice: 'corrupt' | 'unavailable' | null;
  readonly lessonError: boolean;
  readonly saveFailed: boolean;
  /** Increases with every case, used as the React key so each case mounts a fresh Lesson. */
  readonly caseCount: number;
};

export type AppAction =
  | { readonly type: 'answer-first-run'; readonly mode: Mode }
  | { readonly type: 'go-morgue' }
  | { readonly type: 'open-settings' }
  | { readonly type: 'start-lesson'; readonly stageId: number; readonly seed: number }
  | { readonly type: 'case-ended'; readonly result: Result; readonly finishedAt: number; readonly seed: number }
  | { readonly type: 'start-drill' }
  | { readonly type: 'leave-case' }
  | { readonly type: 'set-sound'; readonly sound: boolean }
  | { readonly type: 'set-mode'; readonly mode: Mode }
  | { readonly type: 'reset' }
  | { readonly type: 'dismiss-load-notice' };
```

## Behavior

### Coach: `src/coach/autopsy.ts`

- `timeOfDeath(errorTimeline, durationMs): TimeOfDeath | null` follows decision 2.
- `causeOfDeath(result): CauseOfDeath | null` follows decision 1. It returns the key's `errors` and `attempts` from this case's key stat, its usable mean latency, and the median of the case's usable key means, so the text can say when slowness, not misses, made the key weakest.
- `prognosis(recent): Prognosis` follows decision 3. `have` counts usable lesson results, and `need` is `PROGNOSIS_MIN_RESULTS − have`.
- `weakestKeys(history): string[]` follows decision 6.
- `prescribe(history, allowedKeys, seed): Prescription` calls `pickTargets` and then `generateDrill({ seed, allowedKeys, targetKeys, length: PRESCRIPTION_LENGTH })`, and returns the seed and targets with the text. Coach errors pass through unchanged.
- `buildAutopsy(input): AutopsyReport` calls each of the above once and copies the vital signs from the result. Same input, same report.

None of these throw or change their inputs.

### UI flow: `src/ui/appReducer.ts`

- `initialState(outcome: LoadOutcome)`: the loaded progress; `loadNotice` keeps `'corrupt'` and `'unavailable'` and maps the rest to `null` (R1.2, R1.3); the screen is `first-run` if `firstRunAnswered` is false, otherwise `morgue`.
- `answer-first-run`: sets `mode` and `firstRunAnswered: true`, then goes to the Morgue.
- `start-lesson`: ignored unless the stage id is a whole number from 1 to `unlockedStage`. Calls `generateLesson`. On success it goes to `case` with `kind: 'lesson'` and increments `caseCount`; on error it stays on the Morgue with `lessonError: true`.
- `case-ended`: ignored unless the screen is `case`. Calls `recordResult` with the spec's stage and kind, then `buildAutopsy` with the new key history, the new results, `allowedKeys(getStage(stageId))` and the action's seed. `unlocked` is `getStage(next.unlockedStage)` when it rose, otherwise `null`.
- `start-drill`: ignored unless the screen is `autopsy` and its prescription is ok. Goes to `case` with `kind: 'drill'`, the view's stage id and the stored text.
- `set-sound`, `set-mode`: update the setting.
- `reset`: `resetProgress(progress)`, then the Settings screen. Any autopsy view is gone, because the screen is no longer `autopsy`.
- `leave-case`: ignored unless the screen is `case`. Goes to the Morgue with progress unchanged (decision 14).
- `go-morgue`, `open-settings`, `dismiss-load-notice`: change only the screen or the notice. Each clears `lessonError`.
- `runAction(state, action, save)` follows decision 8. `saveFailed` is set by the last save and kept until the next save.

### Screens

- **App.** Builds the adapter once, creates the initial state with a lazy `useState`, keeps the latest state in a ref, and passes `act(action)` to the screens. `act` adds `freshSeed()` to `start-lesson` and `case-ended`, and `Date.now()` to `case-ended`. The case screen is keyed by `caseCount`.
- **Morgue.** `<h1>The Morgue (home)</h1>`, the load notice with a Dismiss button, the lesson-error notice, the save notice, a list of toe tags, and a Settings button. Each toe tag is an `<article>` with the stage number and name as its heading, its own keys, its status word, and either the requirement text (locked) or a Start lesson button (unlocked and current). Each button's accessible name includes the stage, for example "Start lesson, stage 1, Home row". Locked tags use a dashed border and `--muted` text; the current tag has an `--accent` border. The status word always appears, so colour is never the only signal.
- **Lesson.** Props: `spec`, `onFinish(result)` and `onLeave()`. A Leave case button under the keyboard calls `onLeave` (decision 14). The heading is "Stage N: Name" for a lesson, or "Prescription (next drill): f, j, ;" for a drill. An intro line lists the allowed keys. The session starts on mount through the existing `lessonReducer`. When the phase becomes `ended`, an effect calls `onFinish(getResult(session))` once, guarded by a ref. Touch-only notice, target text, live stats and keyboard stay as they are.
- **Autopsy.** `<h1>Autopsy report (summary)</h1>`, focused on mount. A `--paper` card with `--ink` text holds, in order: the unlock line if any, the Coroner's line, Vital signs (case stats), Time of death (worst 5 seconds), Cause of death (weakest key), Prognosis (trend) and Prescription (next drill). Each section is a `<section>` with an `<h2>` holding both labels, for example "Time of death (worst 5 seconds)". The heatmap sits below the card on the dark background, because its glow needs a dark surface. Buttons: Start prescribed drill (only when the prescription is ok) and Back to the Morgue (home). The save notice shows here when the save failed.
- **Heatmap.** `<section aria-labelledby>` with the heading "Haunted keyboard (weakness heatmap)", the `VirtualKeyboard` with `toWeaknessMap(report.heatmap)`, and a visually hidden `<ul>` "Weakest keys: F 42, J 31, Semicolon 20". Each name comes from the keyboard layout.
- **FirstRun.** `<h1>Choose your mode</h1>` and two buttons. "Haunted: the spooky look, no scares." "Nightmare: genuinely scary. Adds blood, eerie sounds and jump scares, during a lesson after wrong keys and when a case (session) isn't perfect." Under it, the warning "Best with headphones. Contains sudden loud sounds, blood and spiders." Choosing Nightmare turns sound on (nightmare-mode spec). A line says this can be changed in Settings.
- **Settings.** `<h1>Settings</h1>`, a checkbox "Sound (off by default)", a radio group for mode with the same descriptions as FirstRun, Reset my data, and Back to the Morgue (home). Reset opens `ResetDialog`. On confirm, `App` dispatches `reset`, and the dialog returns focus to the Reset my data button. Esc and Cancel close without a change.

### Text (`autopsyText.ts`, `notices.ts`)

| Item | Text |
| --- | --- |
| Time of death | "0:05.0 to 0:10.0, 3 errors", or "No deaths recorded" |
| Cause of death | "F. 3 missed out of 15." When the key's rounded mean latency is above the case's rounded median, slowness is added: "F. 3 missed out of 15, and slow: 420 ms per press against a typical 250 ms.", or with no misses "Semicolon. No misses, but slow: 420 ms per press against a typical 250 ms." Space is named "Space". |
| Prognosis, ready | "Improving over your last 5 lessons: WPM +3, accuracy +1.5 points." The words for each trend are "Improving", "Holding steady", "Slipping" and "Mixed". |
| Prognosis, not ready | "Not enough data yet. Finish 2 more lessons to see a trend." (1 gives "lesson".) |
| Unlock | "Stage 2, Reach, is now unlocked." |
| No prescription | "No prescription (next drill) this time: no keys to drill." |
| Coroner's line | No errors: "A clean case. Nothing to find." Otherwise: "Cause of death (weakest key): F. Treatable." |
| Load notice, corrupt | "Your saved progress could not be read, so you are starting fresh." |
| Load notice, unavailable | "This browser is not letting the app save. Progress lasts until you close the tab." |
| Save failed | "This could not be saved. Progress lasts until you close the tab." |
| Lesson error | "That lesson could not be built. Please try again." |

Numbers use the existing `formatDuration`, `formatWpm` and `formatAccuracy`. Signed changes always show a sign and one decimal place for accuracy.

## Accessibility and motion (R9)

- Every control is a native `<button>`, `<input type="checkbox">` or `<input type="radio">` and gets the existing `:focus-visible` ring.
- Every screen's `<h1>` has `tabIndex={-1}` and takes focus on mount through `useFocusHeading`.
- Contrast: `--ink` on `--paper` is about 13:1; `--text` and `--muted` on `--surface` are both above 4.5:1. `--muted` is never used on `--paper`.
- The only new motion in this spec is a 1.2-second fade-in of the autopsy card (Nightmare motion is in the nightmare-mode spec). The global `prefers-reduced-motion` rule in `tokens.css` turns it off.
- The reset dialog uses native `<dialog>` with `showModal()`, so focus stays inside and Esc cancels.

## Purity and boundaries

- `src/coach/autopsy.ts` falls under the existing coach scan and the no-DOM typecheck.
- `tests/unit/purity.test.ts` gains a glob for `/src/ui/**/*.{ts,tsx}` and two rules for it: no import from `../engine/`, `../coach/`, `../curriculum/` or `../storage/` other than the index, and no `localStorage`. Fixtures check that each rule flags a bad line and allows a good one.
- `src/ui` may use `Math.random`, `Date.now` and `performance.now`. Only `App.tsx`, `seed.ts` and the existing input hooks do.

## Testing strategy

Unit tests go in `tests/unit/coach/` and `tests/unit/ui/`, property tests in `tests/properties/coach/`. Component render tests are `.test.ts` files that call `renderToStaticMarkup(createElement(...))` and check text, roles and attributes.

Property generators:

- **Timeline:** arrays of 0 to 60 whole numbers from 0 to 20, plus a few non-finite and negative values, with a duration from 0 to 300 000 ms. Also real timelines from engine results built with `caseArb` from `tests/properties/arbitraries.ts`.
- **Real result:** `caseArb()` run through `finalState` and `getResult`, keeping the target.
- **History and allowed keys:** `historyArb` and `allowedKeysArb` from `tests/properties/coach/arbitraries.ts`, plus the allowed keys of each curriculum stage.

### Correctness properties

| # | Property | How it is checked | Requirements | Status |
| --- | --- | --- | --- | --- |
| P1 | The time-of-death slice index is inside the timeline | For any timeline: `null`, or `0 ≤ index < length`, `errors` equals the maximum count and is above 0, and no earlier slice has as many. `null` exactly when no slice has a positive count. | R5.2, R10.1 | **Required** |
| P2 | The cause of death is a character in the case's target | For any real result: never `null`, and `target.includes(char)`. If the target has a character other than space, the cause is not space. | R5.3, R10.2 | **Required** |
| P3 | Prescription targets are within the allowed keys | For any history, allowed keys and seed: every target is an allowed key, none is space, there are at most 3 and no duplicates. When ok, the text uses only allowed characters. | R5.5, R10.3 | **Required** |
| P4 | The same autopsy input gives the same report | `buildAutopsy` twice on equal input gives deep-equal reports | R5.5, R7.1 | Optional |
| P5 | Prognosis needs 3 lesson results | `'not-enough-data'` exactly when there are fewer than 3 usable lesson results; otherwise `cases` is `min(5, usable lessons)`. Adding drills never changes the prognosis. | R5.6 | Optional |

## Review answers

1. **Prognosis window.** Lesson results only (decision 3, R5.6).
2. **Drill keys.** The prescription uses the keys of the stage just played (decision 4).
3. **Untyped keys on the heatmap.** A dash, with "no data" in the accessible name (decision 7, R6.3). This departs from the "number label on every key" line in ui-design.md for keys that have no number yet.
4. **Replaying earlier stages.** Every unlocked stage gets a Start lesson button (decision 13, R2.4).
5. **Leaving a case.** A Leave case button returns to the Morgue without recording the case (decision 14, R4.5).
