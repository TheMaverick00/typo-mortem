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
  - A mid-lesson pop-up may cover them, because it pauses the clock and blocks keys for as long as it shows (see below).
  - Outside a pop-up they are never covered. Peek-ins never cover them.
- All text keeps 4.5:1 contrast against whatever is behind it, blood included.
- Under `prefers-reduced-motion` everything still appears, but without motion: each effect shows at its final state.
  - Sound is not motion, so sounds still play under reduced motion, except the end-of-case scare's shriek (see below).

## Haunted mode
- The spooky look and the ambient drone. No scares, no blood, no failed cases (sessions).

## Nightmare design

### Timing
- No animation length cap. Slow creeping effects may last as long as they like.
- The scares may move fast, as long as nothing flashes: the scare face's lunge (about 150 ms), the hand's burst and slam (about 170 ms) with a short screen shake, the other pop-ups' burst (about 150 ms), and the spiders' skitter.

### Where
- Effects may happen during a lesson: creeping darkness, the dimming light, eyes in the dark, rotting typed text, cracked and bleeding keys, whispers, creaks, the heartbeat, the Coroner's decay and peek-ins.
- The end-of-case scare happens on the Autopsy screen. Shorter mid-lesson pop-ups may also happen during a lesson (see below).

### Blood
- Stylized blood (drips, splatters, smears) may appear anywhere except behind or over text: the keyboard, the screen edges, the Coroner, the drawers, headings' surroundings, the autopsy report (summary) and toe tags (stage cards).
- Stylized only: no wounds, body parts or realistic gore.

### Horror figures
- Nightmare scares may show horror figures: a pale hand, spiders, a corpse sitting up under a sheet, a decayed face, a cracked doll, a crawling figure, a face screaming behind glass.
- No wounds, injuries, dismemberment or realistic gore. Decay and pallor are allowed; open flesh and blood on the figures are not.
- Decoration only, hidden from screen readers, and it never carries text or meaning.

### Failed case (session)
- A failed case is any lesson or drill under 100% accuracy.
- It drives the blood and the scare only. Stage unlocking keeps its own rule in both modes: the last 2 lessons or drills on a stage both reach 95% accuracy and that stage's WPM (8, 10 and 12 for stages 1 to 3).

### End-of-case scare
- At least 30 seconds after the last end-of-case scare, timed from when it began. Mid-lesson pop-ups do not hold it back, so a failed case always ends with its scare unless another end-of-case scare began under 30 seconds ago. The cooldown lives in memory only.
  - A failed case inside the cooldown still shows its blood, but no scare.
- On a failed case outside the cooldown, the Autopsy screen dims and stays silent for 800 to 1500 ms (from the screen's seed), then the scare, then the autopsy report (summary).
- Esc, Enter or a click during the pause skips both the pause and the scare.
- Dismiss with Esc, Enter or click. Auto-dismiss 2.5 seconds after the scare appears. Focus returns to the Autopsy heading. The text is announced via `aria-live="polite"`.
- Under reduced motion the end-of-case scare is a static card with no shriek.

### Mid-lesson pop-ups (full scares during a lesson)
- Trigger: random but seeded. Every 2 seconds of active typing there is a small chance, raised by each wrong key in the last 10 seconds of active typing, so sloppy typing makes pop-ups more likely but never predictable. More recent errors never lower the chance. Every Nightmare lesson also gets its first pop-up at a seeded moment 6 to 14 seconds into active typing, even with no mistakes, if the other rules allow it then (otherwise as soon as they do).
- Never in the first 5 seconds of active typing, never within 20 seconds of the last scare of any kind, at most 3 per lesson, and never once fewer than 10 characters are left to type, so the lesson ends quietly before the end-of-case scare.
- Fairness: it sends the engine a blur when it starts and a focus when it ends, so its time is left out of the clock. No keys reach the engine while it shows, and "The Coroner waits..." and the pause fog stay hidden.
- Each one is picked from the pool (the hand, the spiders, the corpse, the glass, the crawler and the mannequin), from the lesson's seed, never the same one twice in a row. The spiders never run over the passage.
- Fast motion is allowed; nothing flashes. The slam and the shriek play with it.
- It dismisses after about 1.5 seconds, or on Esc, Enter or a click, then focus returns to the lesson so typing carries on.
- Under reduced motion it is a still image, with the sounds.

### Peek-ins (during a lesson)
- A peek-in image slides into a side margin, stays about 1 second and retreats, with a breath. It is atmosphere, not a scare: it does not pause the clock, block keys or count towards any cooldown.
- When: at seeded times every 15 to 35 seconds of active typing, and sometimes on a single new error. At least 8 seconds apart.
- Only in the side margins outside the content column, so it never covers the passage, the current character, the next-key highlight or any other text. Where the margins are too narrow (phones), there are none.
- Never during a pop-up, and not in the 3 seconds after one. A pop-up sends a showing peek-in away at once.
- Under reduced motion it appears still, then goes.

### During a lesson
- Creeping darkness: each error darkens the side edges, in the side margins only. The overhead light dims and narrows with it.
- Eyes in the dark: pairs of eyes open in the side margins as errors build, blink slowly and stay. Never near the passage or the keyboard.
- Rotting text: typed characters decay towards a blood-red tint behind the cursor. The current character and pending text never change.
- Possessed keyboard: every key with an error in this lesson cracks and bleeds until the case ends. Its label stays readable.
- The Coroner decays: in four faces (normal and three decayed stages) as live accuracy drops.
- A new lesson starts clean.

### Sound
- On by default, in both modes, and it can be turned off in Settings. It only starts after a user gesture: the first-run click counts. Choosing Nightmare always turns it on.
- Ambient drone (both modes), heartbeat (Nightmare lessons, faster as accuracy falls), a whisper or a creak on each new error (alternating), a breath with each peek-in, and the slam and the shriek (the scares, boosted before the compressor).
- Each sound has a fade-in. Everything stops when the window loses focus and carries on when it returns.
