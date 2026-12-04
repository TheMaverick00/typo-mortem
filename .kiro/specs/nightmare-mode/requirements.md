# Requirements: nightmare-mode

## Introduction
Nightmare mode is the opt-in scary mode. It was built after autopsy-and-flow in two rounds: first the end-of-case scare, blood, the creeping darkness and the sound; then, after a user test found it not scary, effects during typing and a mid-lesson jump scare. This spec records what the app does now. The rules it must keep are in scare-safety.md; where this spec and scare-safety.md differ, scare-safety.md wins. Haunted mode has none of this.

## Glossary
- **Case:** one lesson or drill (a session).
- **Failed case:** in Nightmare mode, any case under 100% accuracy.
- **End-of-case scare:** the ghost face and shriek on the Autopsy screen after a failed case.
- **Mid-lesson scare:** the hand or spiders that appear during a lesson after wrong keys.
- **Wrong keystroke:** a key the engine counted that did not move the cursor.
- **Master cap:** the 0.25 master gain every sound passes through.

## Requirements

### R1 Opt-in and warning
**User story:** As a learner, I want to know what Nightmare mode contains before I choose it.
1. THE first-run screen and Settings SHALL describe Nightmare as "Genuinely scary. Adds blood, eerie sounds and jump scares, during a lesson after wrong keys and when a case (session) isn't perfect."
2. THE Nightmare choice SHALL show the warning "Best with headphones. Contains sudden loud sounds, blood and spiders.", linked to the choice so screen readers read it with it.
3. WHEN the learner chooses Nightmare on the first-run screen, THE app SHALL turn sound on, using that click as the user gesture. Sound SHALL be on by default in both modes, starting on the first-run click, and can be turned off in Settings.
4. Nightmare SHALL never be on unless the learner chose it.

### R2 Sound
**User story:** As a learner, I want the sound to be frightening without ever hurting my ears.
1. All sound SHALL go through one chain: sounds, then a compressor, then a hard limiter that clips at plus or minus 1, then the 0.25 master gain.
2. The shriek SHALL be boosted before the compressor. The everyday mixes (drone plus heartbeat, and ducked drone plus heartbeat plus an error sound) SHALL each stay at or under 1 of the master.
3. THE app SHALL play an ambient drone in both modes, and in Nightmare lessons a heartbeat that speeds from 60 towards 120 bpm as live accuracy falls.
4. WHEN a new error happens in a Nightmare lesson, THE app SHALL play a synthesized whisper or creak, alternating, ducking the drone while it plays. A new one SHALL cut off the last.
5. Every sound SHALL fade in, stop when the window loses focus and carry on when it returns. Sounds SHALL play under reduced motion, except the end-of-case scare's shriek.

### R3 Effects during a Nightmare lesson
**User story:** As a learner, I want the screen to tell me, frighteningly, how my typing is going.
1. Each error SHALL darken the side edges and dim the overhead light, in the side margins only.
2. Pairs of eyes SHALL open in the side margins from the 2nd error, one more pair every 2 errors, up to 6, blinking slowly and staying. They SHALL never come near the passage or the keyboard, and SHALL not show where the margins are too narrow.
3. Typed letters SHALL rot towards blood red behind the cursor. The current character, pending text, missed letters and space marks SHALL not change, and every rot step SHALL keep 4.5:1 contrast on the passage panel.
4. Every key with an error this case SHALL crack and bleed on the virtual keyboard until the case ends. Its label SHALL stay readable and the next-key highlight SHALL stay on top.
5. A small Coroner SHALL sit beside the live stats and decay through four faces as live accuracy drops: normal at 95% and up, then below 95%, below 90% and below 80%.
6. A new lesson SHALL start clean.

### R4 Mid-lesson pop-ups and peek-ins
**User story:** As a learner, I want sloppy typing to be punished with a fright, without it costing me my stats.
1. Every 2 seconds of active typing in a Nightmare lesson, THE app SHALL roll a seeded chance for a pop-up: 6%, plus 4% for each wrong key in the last 10 seconds of active typing, capped at 40%. More recent errors SHALL never lower the chance. Every Nightmare lesson SHALL also get its first pop-up at a seeded moment 6 to 14 seconds into active typing, even with no mistakes, when R4.2 allows it (otherwise as soon as it does).
2. A pop-up SHALL never happen in Haunted mode, in the first 5 seconds of active typing, within 20 seconds of the last scare of any kind, more than 3 times per lesson, or once fewer than 10 characters are left to type.
3. WHEN it starts, THE app SHALL send the engine a blur event; WHEN it ends, a focus event (if the window has focus), so its time is left out of the clock. No key SHALL reach the engine while it shows.
4. "The Coroner waits..." and the pause fog SHALL not show during it.
5. Each pop-up SHALL be picked from the lesson's seed from the pool: the hand (bursts from a drawer, slams, the screen shakes), the spiders (skitter along the edges and across the keyboard, never over the passage), the corpse, the glass, the crawler and the mannequin (each bursts at the screen with a shake; transparent cut-outs, so only the figure shows). It SHALL never be the same as the last one.
6. THE slam and the shriek SHALL play with it, under reduced motion too. Under reduced motion it SHALL be a still image.
7. It SHALL dismiss after 1.5 seconds or on Esc, Enter or a click, then return focus to the lesson heading. A polite live region SHALL announce it.
8. Peek-ins: at seeded times every 15 to 35 seconds of active typing, and on a new error with a seeded 15% chance, at least 8 seconds apart, a peek-in image (a decayed face or a hand in a drawer) SHALL slide into a side margin, stay about 1 second and retreat, with a breath in the error-sound slot. It SHALL not pause the clock, block keys or count towards any cooldown, and SHALL never cover the passage, the current character, the next-key highlight or any text.
9. Peek-ins SHALL never show during a pop-up or in the 3 seconds of active typing after one, and SHALL not show where the side margins are too narrow.

### R5 End-of-case scare
**User story:** As a learner, I want a failed case to end with a fright.
1. WHEN a Nightmare case fails and 30 seconds have passed since the last end-of-case scare (mid-lesson pop-ups do not count), THE Autopsy screen SHALL dim, pause silently for 800 to 1500 ms, then show the ghost face with the shriek, then the autopsy report (summary).
2. Esc, Enter or a click during the pause SHALL skip the pause and the scare. The scare SHALL dismiss on Esc, Enter, a click or after 2.5 seconds, return focus to the Autopsy heading, and be announced politely.
3. Under reduced motion it SHALL be a static card with no shriek.

### R6 Blood and safety
**User story:** As a learner, I want it scary but never harmful or gory.
1. Blood SHALL be stylized (drips, splatters, smears), decorative and hidden from screen readers, and never behind or over text.
2. Nothing SHALL flash more than 3 times in any second.
3. Under reduced motion every effect SHALL still appear, at its final state.
4. Every third-party or generated asset SHALL be listed in CREDITS.md.
