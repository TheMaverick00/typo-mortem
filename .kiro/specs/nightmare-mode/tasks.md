# Implementation Plan: nightmare-mode

Each task was one commit, made after `npm run typecheck` and `npm test -- --run` passed. Tasks 1 to 9 are done. Task 10 is the reviewer's manual checklist.

- [x] 1. Steering: rewrite scare-safety.md around five non-negotiable rules, and loosen the rest for Nightmare mode
  - Later updates: ui-design.md and coach-voice.md match it; the mid-lesson scare is allowed.
  - _Requirements: R6_
- [x] 2. Sound on with Nightmare, and the loud but capped shriek
  - Choosing Nightmare on the first-run screen turns sound on, with the warning. (Later: sound is on by default in both modes.)
  - Compressor and hard limiter on the master bus; the shriek boosted before them.
  - Tests: reducer, render of the warning, the chain's order, compressor settings, limiter curve, and a property test that output never passes the cap.
  - _Requirements: R1.2, R1.3, R2.1, R2.2_
- [x] 3. Eyes in the dark
  - _Requirements: R3.2_
- [x] 4. Rotting text, with a contrast test for every rot step
  - _Requirements: R3.3_
- [x] 5. Possessed keyboard, with contrast tests for the key and its blood
  - _Requirements: R3.4_
- [x] 6. Whisper and creak on each new error
  - _Requirements: R2.4_
- [x] 7. The Coroner's decay beside the live stats
  - _Requirements: R3.5_
- [x] 8. Mid-lesson scare
  - Pure trigger in `midScareTrigger.ts` with property tests; the hand and spider art compressed to WebP and credited; the clock paused through blur and focus; keys blocked; the shriek; 1.5 s dismissal; focus back to the lesson.
  - _Requirements: R4_
- [x] 9. Fixes after testing
  - The second scare of a lesson is always the other kind, and the art is preloaded.
  - The trigger counts 3 wrong keys in total, not in a row.
  - The Nightmare description says it is scary and that scares come during lessons.
  - _Requirements: R1.1, R4.1, R4.5_
- [ ] 10. Manual checklist, in `npm run dev`
  - Nightmare from the first-run screen plays sound at once; Haunted stays silent.
  - In a Nightmare lesson, errors bring the darkness, eyes, rot, cracked keys, whispers and creaks, and the Coroner decays.
  - Every 3 wrong keys bring the hand or the spiders; the second scare is the other one; the clock does not count scare time; typing carries on after Esc, Enter, a click or 1.5 s.
  - With reduced motion on, everything shows still and nothing moves.
  - _Requirements: all_
