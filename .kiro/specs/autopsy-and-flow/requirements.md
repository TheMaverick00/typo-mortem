# Requirements: autopsy-and-flow

## Introduction

This spec joins the finished pieces into the core loop from product.md: pick a stage, type a lesson, see the autopsy report (summary), take the prescription (next drill). The pure autopsy calculations live in `src/coach/autopsy.ts`. The screens live in `src/ui` and follow `ui-design.md` and `ui-engine-boundary.md`. The UI reaches the engine, the coach, the curriculum and storage only through their index files. The Lesson screen stops using `HOME_ROW_PASSAGE` and types generated lessons instead.

The jumpscare is out of scope. This spec stores the sound and mode settings that a later scare spec will read, but nothing on screen changes with them yet.

> Update: Nightmare mode, its scares and its sound were built later. See the nightmare-mode spec and scare-safety.md, which take precedence over this spec wherever they differ.

## Glossary

- **Case:** one finished lesson or drill (a session).
- **Morgue:** the home screen.
- **Toe tag:** the card for one stage on the Morgue.
- **Current stage:** the highest unlocked stage (`progress.unlockedStage`).
- **Autopsy report:** the summary screen shown after every case.
- **Slice:** one 5-second bucket of the engine's `errorTimeline`. Slice i covers active time from 5i to 5(i+1) seconds.
- **Time of death:** the slice with the most errors in the case.
- **Cause of death:** the case's weakest key (worst key).
- **Vital signs:** the case's WPM, accuracy, error count and duration.
- **Prognosis:** the trend over the last 5 saved lesson results.
- **Prescription:** the next drill. It targets the 3 weakest keys overall and has its own stored seed.
- **Heatmap:** the haunted keyboard, where each key's glow and number show its long-term weakness.
- **Load notice:** the `notice` from `loadProgress`: `'missing'`, `'corrupt'`, `'unavailable'` or `null`.

## Requirements

### R1 Loading progress
**User story:** As a learner, I want my progress back when I open the app, and to be told only when something went wrong.

1. WHEN the app starts, THE app SHALL load progress with `loadProgress(createLocalStorageAdapter())`.
2. IF the load notice is `'corrupt'` or `'unavailable'`, THEN the Morgue SHALL show a plain notice that says what happened and what it means for the learner. The notice SHALL be dismissible.
3. THE app SHALL NOT show a notice for `'missing'` or `null`.
4. THE app SHALL save progress only through `saveProgress` with the same adapter.

### R2 The Morgue (home)
**User story:** As a learner, I want to see every stage and which one I am on, so that I know where I stand in the course.

1. THE Morgue SHALL show one toe-tag card (stage card) per stage in `STAGES`, in course order, with the stage number, name and own keys.
2. Each card SHALL show its status in words: "Unlocked" for a stage below the current stage, "Current" for the current stage, and "Locked" for a stage above it.
3. A locked card SHALL state its unlock requirement in words, built from the previous stage's data. Example: "Unlocks when your last 2 lessons or drills on stage 1, Home row, both reach 95% accuracy and 8 WPM."
4. Every unlocked card ("Unlocked" or "Current") SHALL have a Start lesson button for its stage. Locked cards SHALL NOT have one.
5. Status SHALL NOT be shown by colour alone.
6. THE Morgue SHALL have a Settings button.

### R3 Starting a lesson
**User story:** As a learner, I want fresh text every time I start a lesson, so that I practise the keys and not a memorised passage.

1. WHEN the learner selects Start lesson, THE app SHALL call `generateLesson(stageId, seed)` for that card's stage with a fresh seed, and start a case on the returned text.
2. A fresh seed SHALL be a whole number from 0 to 2^31 − 1, drawn in `src/ui` for each start.
3. THE UI SHALL NOT use `HOME_ROW_PASSAGE`.
4. IF `generateLesson` returns an error, THEN the app SHALL stay on the Morgue and show a plain notice instead of starting a case.
5. THE Lesson screen SHALL name the stage and list its allowed keys, and SHALL keep the "Best on a physical keyboard" notice on touch-only devices.

### R4 Finishing a case
**User story:** As a learner, I want every finished lesson and drill remembered and explained, so that the coach learns from all my typing.

1. WHEN a lesson or drill ends, THE app SHALL call `recordResult(progress, result, { stageId, kind, finishedAt })`, where `result` is `getResult(session)`, `kind` is `'lesson'` or `'drill'`, and `finishedAt` is `Date.now()`.
2. THE app SHALL then call `saveProgress` once with the new progress, and show the Autopsy screen.
3. IF saving fails, THEN the Autopsy screen SHALL show a plain notice that this case could not be saved. The new progress SHALL still be used for the rest of the visit.
4. Each ended case SHALL be recorded exactly once.
5. THE case screen SHALL have a Leave case button. WHEN the learner selects it, THE app SHALL return to the Morgue without recording or saving the case.

### R5 The Autopsy screen
**User story:** As a learner, I want a short report after every case that says what went wrong and what to do next.

1. Every section SHALL show the plain label beside the themed one, for example "Cause of death (weakest key)". The screen heading SHALL be "Autopsy report (summary)".
2. **Time of death (worst 5 seconds)** SHALL show the slice with the most errors, as a time range and its error count. On a tie, the earliest slice SHALL win. IF the case has no errors, THEN it SHALL say "No deaths recorded".
3. **Cause of death (weakest key)** SHALL show the case's weakest key, scored with the coach's weakness formula on this case's key stats alone, with that key's misses and attempts in this case. WHEN the key was slower than the case's typical key, THE text SHALL also say so, with both times in milliseconds. Space SHALL NOT be the cause of death unless it is the only key in the case.
4. **Vital signs (case stats)** SHALL show WPM, accuracy, errors and duration.
5. **Prescription (next drill)** SHALL show the 3 target keys chosen by `pickTargets` from the long-term key history (after this case) and the allowed keys of the case's stage. Its drill text SHALL be built with `generateDrill` from a fresh seed, and the seed, targets and text SHALL be stored with the report.
6. **Prognosis (trend)** SHALL appear only when at least 3 saved lesson results exist. It SHALL describe the trend in WPM and accuracy over the last 5 saved lesson results. Drill results SHALL NOT count. With fewer than 3 lesson results, it SHALL say there is not enough data yet and how many more cases are needed.
7. IF this case unlocked a stage, THEN the screen SHALL say so by stage number and name.
8. WHEN the Autopsy screen appears, focus SHALL move to its heading.
9. THE report SHALL use `--ink` text on a `--paper` surface. The Coroner's lines SHALL follow coach-voice.md: short, dry, warm, never shaming.

### R6 The haunted keyboard heatmap
**User story:** As a learner, I want to see which keys are weak across all my cases, without relying on colour.

1. THE Autopsy screen SHALL show the keyboard heatmap built from `weaknessScores` on the long-term key history.
2. Each character key with data SHALL show its weakness as a one-hue glow AND a number label from 0 to 100.
3. A character key with no data SHALL show a dash instead of a number and no glow, and its accessible name SHALL include "no data".
4. THE heatmap SHALL include a text list of the 3 weakest keys with their numbers, visually hidden and read by screen readers.
5. Each key's accessible name SHALL include its weakness number, or "no data".

### R7 Starting the prescription
**User story:** As a learner, I want the drill I was prescribed to be the one I get.

1. WHEN the learner selects Start prescribed drill, THE app SHALL start a case on exactly the stored prescription text, without generating new text.
2. That case SHALL be recorded with `kind: 'drill'` and the stage id the prescription was built for.
3. IF the report has no prescription (the coach returned an error), THEN the Start prescribed drill button SHALL NOT be shown, and the section SHALL say why in plain words.
4. THE Autopsy screen SHALL also have a Back to the Morgue (home) button.

### R8 Settings and first run
**User story:** As a learner, I want to choose how spooky the app is and to start over when I like.

1. THE Settings screen SHALL offer a sound on or off control (on by default since the nightmare-mode work) and a mode choice of Haunted or Nightmare, each with a plain description.
2. WHEN a setting changes, THE app SHALL update `progress.settings` and save.
3. Settings SHALL offer Reset my data. WHEN the learner selects it, THE app SHALL ask for confirmation in a modal dialog that says what is deleted (cases, unlocked stages and key history) and what stays (settings). Cancel SHALL have initial focus.
4. WHEN the learner confirms, THE app SHALL call `resetProgress`, save, discard any stored report and prescription, and return focus to the Reset my data button. WHEN the learner cancels, nothing SHALL change.
5. WHEN the app starts with `settings.firstRunAnswered` false, THE app SHALL ask once, before the Morgue: Haunted or Nightmare. The answer SHALL set `settings.mode` and `settings.firstRunAnswered: true`, and be saved.
6. WHEN `firstRunAnswered` is true, THE first-run question SHALL NOT appear.

### R9 Accessibility, motion and boundaries
**User story:** As a learner and as a developer, I want every screen usable by keyboard and the layers kept apart.

1. Every control SHALL be reachable and usable by keyboard and show a visible focus ring.
2. Text SHALL meet 4.5:1 contrast against its background.
3. Any motion SHALL take 1 second or longer, never flash faster than once per second, and stop under `prefers-reduced-motion`. (Nightmare mode's scares are the one exception to the 1-second rule; see scare-safety.md.)
4. WHEN the screen changes, focus SHALL move to the new screen's main heading.
5. Code in `src/ui` SHALL import from `src/engine`, `src/coach`, `src/curriculum` and `src/storage` only through their index files, and SHALL NOT mention `localStorage`. The purity source scan SHALL check this.
6. `src/coach/autopsy.ts` SHALL be pure TypeScript under the existing coach purity rules: no React, no DOM, no clock reads, no `Math.random`. Its constants SHALL live in `src/coach/constants.ts`.
7. THE app SHALL make no network calls and add no runtime dependency.

### R10 Correctness properties
1. The time-of-death slice index SHALL be inside the timeline: from 0 to `errorTimeline.length − 1`.
2. The cause of death SHALL be a character of the case's target.
3. Every prescription target SHALL be one of the allowed keys.
