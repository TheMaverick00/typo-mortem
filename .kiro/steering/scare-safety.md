# Scare safety

Nightmare mode should be genuinely scary. Only the rules under "Non-negotiable" are fixed.
Everything under "Nightmare design" describes how the app works today and may be pushed further.

## Non-negotiable (both modes)
- Nothing flashes or strobes: no more than 3 flashes in any second, and no rapid light/dark alternation.
- Output volume never exceeds the 0.25 master cap.
  - All sound goes through one chain: sounds → compressor → hard limiter (clips at ±1) → master gain 0.25 → output.
  - The hard limiter is what guarantees the cap, so a sound may be boosted before the compressor.
- Nightmare is opt-in only, and the first-run screen warns: "Best with headphones. Contains sudden loud sounds, blood and spiders."
- While typing is live during a lesson, the passage, the current character and the next-key highlight stay fully readable.
  - A mid-lesson scare may cover them, because it pauses the clock and blocks keys for as long as it shows (see below).
  - Outside a mid-lesson scare they are never covered.
- All text keeps 4.5:1 contrast against whatever is behind it, blood included.
- Under `prefers-reduced-motion` everything still appears, but without motion: each effect shows at its final state.
  - Sound is not motion, so sounds still play under reduced motion, except the end-of-case scare's shriek (see below).

## Haunted mode
- The spooky look and the ambient drone. No scares, no blood, no failed cases (sessions).

## Nightmare design

### Timing
- No animation length cap. Slow creeping effects may last as long as they like.
- The scares may move fast, as long as nothing flashes: the scare face's lunge (about 150 ms), the hand's burst and slam (about 170 ms) with a short screen shake, and the spiders' skitter.

### Where
- Effects may happen during a lesson: creeping darkness, the dimming light, eyes in the dark, rotting typed text, cracked and bleeding keys, whispers, creaks, the heartbeat and the Coroner's decay.
- The end-of-case scare happens on the Autopsy screen. A shorter mid-lesson scare may also happen during a lesson (see below).

### Blood
- Stylized blood (drips, splatters, smears) may appear anywhere except behind or over text: the keyboard, the screen edges, the Coroner, the drawers, headings' surroundings, the autopsy report (summary) and toe tags (stage cards).
- Stylized only: no wounds, bodies, body parts or realistic gore.
- Decoration only, hidden from screen readers, and it never carries text or meaning.

### Failed case (session)
- A failed case is any lesson or drill under 100% accuracy.
- It drives the blood and the scare only. Stage unlocking keeps its own rule (95% accuracy and 10 WPM) in both modes.

### End-of-case scare
- At least 30 seconds after the last scare of either kind, timed from when it began. The cooldown lives in memory only.
  - A failed case inside the cooldown still shows its blood, but no scare.
- On a failed case outside the cooldown, the Autopsy screen dims and stays silent for 800 to 1500 ms (from the screen's seed), then the scare, then the autopsy report (summary).
- Esc, Enter or a click during the pause skips both the pause and the scare.
- Dismiss with Esc, Enter or click. Auto-dismiss 2.5 seconds after the scare appears. Focus returns to the Autopsy heading. The text is announced via `aria-live="polite"`.
- Under reduced motion the end-of-case scare is a static card with no shriek.

### Mid-lesson scare
- Trigger: 3 wrong keystrokes, not necessarily in a row. Correct keys in between do not reset the count; a scare does.
- At most 2 per lesson, and none within 15 seconds of the last scare of either kind. The end-of-case scare keeps its own 30-second cooldown, timed from the last scare of either kind.
- Fairness: it sends the engine a blur when it starts and a focus when it ends, so its time is left out of the clock. No keys reach the engine while it shows, and "The Coroner waits..." and the pause fog stay hidden.
- One of two: the first is picked from the lesson's seed and the second is always the other one, so a lesson with two scares shows both: a pale hand bursts out of a morgue drawer, slams against the screen and shakes; or spiders pour out of a drawer and skitter across the edges and the keyboard, never over the passage.
- Fast motion is allowed; nothing flashes. The shriek plays with it.
- It dismisses after about 1.5 seconds, or on Esc, Enter or a click, then focus returns to the lesson so typing carries on.
- Under reduced motion it is a still image, with the shriek.

### During a lesson
- Creeping darkness: each error darkens the side edges, in the side margins only. The overhead light dims and narrows with it.
- Eyes in the dark: pairs of eyes open in the side margins as errors build, blink slowly and stay. Never near the passage or the keyboard.
- Rotting text: typed characters decay towards a blood-red tint behind the cursor. The current character and pending text never change.
- Possessed keyboard: every key with an error in this lesson cracks and bleeds until the case ends. Its label stays readable.
- The Coroner decays: in four faces (normal and three decayed stages) as live accuracy drops.
- A new lesson starts clean.

### Sound
- On by default, in both modes, and it can be turned off in Settings. It only starts after a user gesture: the first-run click counts. Choosing Nightmare always turns it on.
- Ambient drone (both modes), heartbeat (Nightmare lessons, faster as accuracy falls), a whisper or a creak on each new error (alternating), and the shriek (both scares, boosted before the compressor).
- Each sound has a fade-in. Everything stops when the window loses focus and carries on when it returns.
