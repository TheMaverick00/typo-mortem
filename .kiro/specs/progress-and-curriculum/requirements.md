# Requirements: progress-and-curriculum

## Introduction

Pure TypeScript logic for the course and the learner's saved progress. `src/curriculum` holds the stage data, the unlock rule, lesson generation and the progress model. `src/storage` saves and loads progress through a small storage adapter that is passed in as a parameter, so every storage function can be tested without a browser. Only the localStorage adapter touches `localStorage`, and always inside try/catch. Both folders follow the purity rules of `src/engine` and `src/coach`, and import from those folders only through their index files. The UI wiring (stage picker, notices, reset dialog) is out of scope. The current Lesson screen keeps `HOME_ROW_PASSAGE`; Phase D switches it to `generateLesson`.

## Glossary

- **Stage:** one step of the course, with its own new keys and pass thresholds.
- **Own keys:** the keys a stage introduces.
- **Allowed keys:** a stage's own keys, the own keys of every earlier stage, and space.
- **Lesson:** a session (case) on a stage's generated lesson text. Lessons count toward unlocking.
- **Drill:** a session (case) on a prescription (next drill) from the coach. Drills count toward unlocking for the stage they were prescribed from, exactly like lessons.
- **Saved result:** the record of one finished lesson or drill, stored in progress.
- **Thresholds:** a stage's minimum accuracy (percent) and minimum WPM.
- **Progress:** everything the app keeps between visits: the highest unlocked stage, recent saved results, long-term key history (from the coach) and settings.
- **Storage adapter:** an object with `read` and `write` methods that the storage logic receives as a parameter.
- **Notice:** a flag on a load outcome that tells the UI progress could not be loaded and defaults are in use.

## Requirements

### R1 Stages as data
**User story:** As a learner, I want the course split into small stages, so that I learn a few keys at a time.

1. THE curriculum SHALL define the stages as data in one module:

   | Stage | Name | Own keys | Min accuracy | Min WPM |
   | --- | --- | --- | --- | --- |
   | 1 | Home row | `a s d f j k l ;` | 95 | 8 |
   | 2 | Reach | `g h` | 95 | 10 |
   | 3 | Top row | `q w e r t y u i o p` | 95 | 12 |

2. Each stage's allowed keys SHALL be its own keys, the own keys of every earlier stage, and space, with no duplicates.
3. Stage ids SHALL be the whole numbers 1 to the number of stages, in course order.
4. Adding, removing or editing a stage SHALL need a change to the stage data only.

### R2 Saved results
**User story:** As a learner, I want each finished lesson or drill remembered, so that the app can track my progress.

1. A saved result SHALL record `stageId`, `kind` (`'lesson'` or `'drill'`) and `finishedAt` (milliseconds since the Unix epoch, supplied by the caller).
2. A saved result SHALL also record these fields of the engine's `Result`: `wpm`, `accuracy`, `errorCount`, `durationMs`, `keyStats` and `errorTimeline`.
3. THE curriculum SHALL NOT read the clock. The caller supplies `finishedAt`.

### R3 Unlocking
**User story:** As a learner, I want the next stage to open when I have shown I am ready, so that I move on at the right time.

1. A lesson result SHALL meet a stage's thresholds WHEN its accuracy is at least the stage's minimum accuracy AND its WPM is at least the stage's minimum WPM.
2. WHEN the last two results (lessons or drills) in stage N both meet stage N's thresholds, THE app SHALL unlock stage N+1.
3. Drill results SHALL count toward unlocking exactly like lesson results, for the stage they were prescribed from.
4. A stage SHALL NOT unlock when either of the last two results of the stage before it is below either threshold.
5. Unlocking SHALL never lower the unlocked stage, and SHALL never go past the last stage.
6. A stage N+1 SHALL only be unlocked by stage N's results when stage N is itself unlocked.

### R4 Lesson generation
**User story:** As a learner, I want fresh lesson text for my stage, so that I practise its keys without memorising a passage.

1. `generateLesson(stageId, seed)` SHALL call the coach's `generateDrill` with the stage's own keys as targets, the stage's allowed keys as allowed keys, the given seed, and a length of 120.
2. THE targets SHALL be the stage's own keys rotated left by `seed` modulo the number of own keys, so a different key comes last, and gets fewer occurrences when they do not all fit, from one seed to the next. A negative seed SHALL use the non-negative remainder, and a non-finite seed SHALL use a rotation of 0.
3. The lesson text SHALL contain only the stage's allowed characters.
4. The same stage id and seed SHALL give the same text.
5. IF the stage id is unknown, THEN `generateLesson` SHALL return the error `'unknown-stage'`. It SHALL return `{ ok: true, text }` or `{ ok: false, error }` and SHALL NOT throw.
6. THE coach SHALL NOT change for this spec.

### R5 Saving and loading progress
**User story:** As a learner, I want my progress kept between visits and never lost to a broken save, so that the app is safe to use.

1. Progress SHALL contain:
   - `schemaVersion: 1`
   - `unlockedStage`, the highest unlocked stage id, 1 by default
   - `results`, the latest 200 saved results, oldest first, empty by default
   - `keyHistory`, the long-term key history built with the coach's `mergeResult`, empty by default
   - `settings`: `sound` (true by default), `mode` (`'haunted'` or `'nightmare'`, `'haunted'` by default) and `firstRunAnswered` (false by default)
2. WHEN a lesson or drill finishes, THE curriculum SHALL return new progress with the saved result appended, the oldest results dropped beyond 200, the result's key stats merged into the key history and the unlock rule (R3) applied. The old progress SHALL stay unchanged.
3. THE storage logic SHALL save and load progress only through the storage adapter it receives as a parameter.
4. Only the localStorage adapter SHALL touch `localStorage`, and every access SHALL be inside try/catch.
5. IF stored data is missing, THEN loading SHALL return default progress with the notice `'missing'`.
6. IF stored data is not valid JSON, has another schema version, or fails validation, THEN loading SHALL return default progress with the notice `'corrupt'`.
7. IF the adapter throws or reports a failure, THEN loading SHALL return default progress with the notice `'unavailable'`.
8. Loading and saving SHALL NOT throw for any stored data or any adapter behaviour.
9. Saving SHALL report success or failure as a value.
10. Saving valid progress and then loading it SHALL return equal progress with no notice.
11. THE UI SHALL show a notice only for `'corrupt'` and `'unavailable'`, never for `'missing'`. This is recorded here for the UI spec; the UI itself is out of scope.

### R6 Reset
**User story:** As a learner, I want to start over, so that I can retake the course from the beginning.

1. `resetProgress(progress)` SHALL return default progress, except that it SHALL keep the given progress's settings. Results, the unlocked stage and the key history SHALL return to their defaults.
2. The given progress SHALL stay unchanged.
3. The confirmation dialog and the save after a reset belong to the UI and are out of scope.

### R7 Purity and boundaries
**User story:** As a developer, I want this logic as testable as the engine and the coach, so that progress behaves the same in every test run.

1. Code in `src/curriculum` and `src/storage` SHALL NOT import React or React DOM, and SHALL NOT use DOM APIs, `Date.now`, `new Date`, `performance.now` or `Math.random`.
2. Code in `src/curriculum` and `src/storage` SHALL import from the engine and the coach only through `src/engine/index.ts` and `src/coach/index.ts`. Code in `src/storage` SHALL import from the curriculum only through `src/curriculum/index.ts`.
3. The no-DOM typecheck and the source-scan purity test SHALL cover `src/curriculum` and `src/storage`.
4. The source-scan purity test SHALL fail any mention of `localStorage` in `src/curriculum` or `src/storage` outside the localStorage adapter.
5. Every constant in R3 to R5 SHALL live in one constants file per folder.
