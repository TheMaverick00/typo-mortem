# Requirements: typing-engine

## Introduction

A pure TypeScript typing engine in `src/engine`. It tracks a typing session against a target text, records keystrokes and computes results. It never imports React.

## Glossary

- **Target text:** The text the learner types. Printable ASCII only (U+0020 to U+007E).
- **Key event:** An input event with a key value, a timestamp, a repeat flag, a composing flag and Ctrl, Meta and Alt flags.
- **Keystroke:** A key event the engine does not ignore. It is either correct or incorrect.
- **Error:** A target position that received at least one incorrect keystroke. Its time is the time of the first incorrect keystroke at that position.
- **Error count:** The number of errors (missed positions).
- **Total keystrokes:** The number of correct and incorrect keystrokes.
- **Attempted positions:** The cursor position, plus 1 if the position at the cursor already has an error.
- **Active time:** Time on the session clock, excluding paused time.
- **Latency sample:** The active time between two consecutive correct keystrokes.

## Requirements

### R1 Session start
**User story:** As a learner, I want a session to begin from a clean state, so that results reflect only this attempt.

1. WHEN a session starts, THE engine SHALL load the target text, set the cursor to 0 and record no keystrokes.
2. IF the target text is empty, THEN THE engine SHALL reject the session start with an error and SHALL NOT create a session.
3. IF the target text contains any character outside U+0020 to U+007E, THEN THE engine SHALL reject the session start with an error and SHALL NOT create a session.
4. WHILE no session is active, THE engine SHALL ignore all key events.
5. WHEN the first correct or incorrect keystroke arrives, THE engine SHALL start the session clock.

### R2 Correct keystroke
**User story:** As a learner, I want correct keys to move me forward, so that I can progress through the text.

1. WHEN the user presses a printable key equal to the expected character, THE engine SHALL advance the cursor and record a correct keystroke with its latency sample, if any, as defined in R8.
2. THE engine SHALL compare the pressed character to the expected character exactly, including case, and SHALL treat the space key as the character " ".

### R3 Incorrect keystroke
**User story:** As a learner, I want a wrong key to be counted without moving me, so that I must correct it before continuing.

1. WHEN the user presses a printable key not equal to the expected character, THE engine SHALL record an error once for that position and SHALL NOT advance the cursor.
2. WHEN the user presses further incorrect printable keys at a position that already has an error, THE engine SHALL leave the error count unchanged.
3. WHEN the user presses a key whose value is a single character outside U+0020 to U+007E, THE engine SHALL treat it as an incorrect keystroke.

### R4 Ignored events
**User story:** As a learner, I want non-typing input to be ignored, so that it does not distort my results.

1. WHEN a key event is a key repeat, is part of IME composition, has Ctrl, Meta or Alt held, or has a key value longer than one character, THE engine SHALL ignore it.
2. WHEN the user presses Backspace, THE engine SHALL ignore it.
3. WHEN the user presses Enter, THE engine SHALL ignore it.

### R5 Session end
**User story:** As a learner, I want results when I finish, so that I can see how I did.

1. WHEN the final character is typed correctly, THE engine SHALL end the session and compute duration, WPM, accuracy and per-key statistics.
2. WHEN the session ends, THE engine SHALL include total keystrokes, error count and errorTimeline in the result.
3. WHEN a session has ended, THE engine SHALL ignore all further key events.
4. WHEN the user abandons a session before the final character, THE engine SHALL discard it without computing results.

### R6 Blur and focus
**User story:** As a learner, I want time away from the window not to count, so that interruptions do not lower my score.

1. WHILE the window is blurred, THE engine SHALL pause the clock and resume it on focus.
2. WHEN the window is blurred before the session clock has started, THE engine SHALL leave the clock unstarted until the first correct or incorrect keystroke.
3. WHEN a focus event arrives while the clock is not paused, or a blur event arrives while it is already paused, THE engine SHALL ignore it.
4. WHILE the window is blurred, THE engine SHALL ignore key events.

### R7 Metrics
**User story:** As a learner, I want standard speed and accuracy figures, so that I can compare sessions.

1. THE engine SHALL compute WPM as correct characters / 5 / elapsed minutes and accuracy as a number from 0 to 100.
2. THE engine SHALL compute duration and elapsed time as the active time from the clock start to the final correct keystroke.
3. THE engine SHALL compute accuracy as (attempted positions − error count) / attempted positions × 100, rounded to one decimal place. At session end, attempted positions equal the target length.
4. IF attempted positions are 0, THEN THE engine SHALL report accuracy as 0.
5. IF elapsed time is zero, THEN THE engine SHALL report WPM as 0 and SHALL NOT produce NaN or Infinity.

### R8 Latency
**User story:** As a learner, I want my speed per key measured fairly, so that the autopsy finds my real weak keys.

1. THE engine SHALL measure latency as the active time between consecutive correct keystrokes, excluding paused time.
2. THE engine SHALL NOT record a latency sample for the first correct keystroke.
3. WHEN an incorrect keystroke arrives, THE engine SHALL NOT record a latency sample and SHALL NOT reset the latency measurement.
4. WHEN a correct keystroke's timestamp is not greater than the previous correct keystroke's timestamp, THE engine SHALL record a latency of 0 and SHALL NOT record a negative latency.

### R9 Event order and determinism
**User story:** As a developer, I want the engine to be predictable, so that it can be tested with property tests.

1. WHEN two key events arrive in order, THE engine SHALL process them one at a time in arrival order, so the second sees the cursor left by the first.
2. THE engine SHALL take all timestamps from the input events and SHALL NOT read the system clock.

### R10 Per-key statistics
**User story:** As a learner, I want statistics for each key, so that the autopsy can name my weakest keys.

1. WHEN the session ends, THE engine SHALL report for each distinct target character its attempts (the number of target positions with that character), its errors (the number of those positions that are errors) and the mean of its latency samples.
2. IF a target character has no latency samples, THEN THE engine SHALL report its mean latency as null.
3. THE engine SHALL count every correct and incorrect keystroke in total keystrokes, separately from the error count.

### R11 Error timeline
**User story:** As a learner, I want to see when my errors happened, so that the autopsy can show how my session went.

1. WHEN the session ends, THE engine SHALL report errorTimeline as the number of errors in each 5-second bucket of active time, where bucket i covers active time from 5i seconds up to but not including 5(i+1) seconds, and paused time is excluded.
2. THE engine SHALL give errorTimeline exactly floor(activeMs / 5000) + 1 buckets, where activeMs is the session's active time in milliseconds, including empty trailing buckets.
3. IF the session's active time is zero, THEN THE engine SHALL report errorTimeline as [0].
4. THE engine SHALL make the errorTimeline buckets sum to the error count.

### R12 Live metrics
**User story:** As a learner, I want to see my speed and accuracy while I type, so that I can adjust during the lesson.

1. WHILE a session is active, WHEN the caller requests a snapshot with the current timestamp, THE engine SHALL return a snapshot containing cursor position, error count, total keystrokes, attempted positions, active elapsed time, WPM and accuracy.
2. THE engine SHALL compute live WPM as the cursor position / 5 / active minutes, where active time runs from the first correct or incorrect keystroke to the supplied timestamp, excluding paused time.
3. WHILE no correct or incorrect keystroke has been recorded, THE engine SHALL report the snapshot's active elapsed time, WPM and accuracy as 0.
4. IF the snapshot's active time is zero, THEN THE engine SHALL report WPM as 0 and SHALL NOT produce NaN or Infinity.
5. WHEN the caller requests a snapshot, THE engine SHALL NOT change the session state.
6. WHEN the caller requests a snapshot of an ended session with the session end timestamp, THE engine SHALL return active elapsed time, WPM and accuracy equal to the final result's duration, WPM and accuracy.

### R13 Non-finite timestamps
**User story:** As a developer, I want bad timestamps to be harmless, so that one faulty event cannot crash the engine or corrupt a session.

1. IF an event's timestamp is not a finite number or its absolute value is greater than 1e10, THEN THE engine SHALL ignore the event.
2. IF the caller requests a snapshot with a timestamp that is not a finite number or whose absolute value is greater than 1e10, THEN THE engine SHALL return the snapshot at the last processed reading, meaning the active time as of the last processed event, or 0 before the first keystroke.

### R14 Timestamp rounding
**User story:** As a developer, I want whole-millisecond timestamps, so that results do not depend on floating-point noise.

1. THE engine SHALL round every incoming timestamp, from events and from snapshot requests, to whole milliseconds before using it.

### R15 Target length
**User story:** As a learner, I want lessons of a sensible length, so that the engine stays fast.

1. IF the target text is longer than 1000 characters, THEN THE engine SHALL reject the session start with a 'too-long' error and SHALL NOT create a session.
