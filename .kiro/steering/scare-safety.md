---
inclusion: auto
name: scare-safety
description: Rules for jumpscare effects covering accessibility, sound, flashing and timing
---

# Scare safety

## Where and when
- Scares only on the Autopsy screen, never during a lesson.
- In Nightmare mode, gradual edge darkening and the heartbeat are allowed during a lesson. They are atmosphere, not scares: slow, edge-only or audio-only, and never covering the passage. The scare itself still never happens during a lesson.
- Opt-in only.
- At least 30 seconds between two scares, timed from when the last one began.
  - A failed case (session) inside the cooldown still shows its blood, but no scare.
  - The cooldown lives in memory only, so reloading the app resets it.

## Visual
- Max animation 1.2 seconds.
- No more than 3 flashes in any second, and no strobing.

## Failed case (session)
- In Nightmare mode, a failed case is any lesson or drill under 100% accuracy.
- Haunted mode never fails a case.
- A failed case only drives the blood and the scare. Stage unlocking keeps its own rule (95% accuracy and 10 WPM) in both modes.
- On a failed case outside the cooldown, the Autopsy screen opens with a pause, then the scare, before the autopsy report (summary) shows.
## The pause before the scare
- The screen dims and stays silent for 800 to 1500 ms, picked from the screen's seed. The dim fades in over 1 second.
- Esc, Enter or a click during the pause skips both the pause and the scare.
- Under reduced motion the dim appears at once and the pause still happens, because a wait is not motion.
- The 2.5-second auto-dismiss starts when the scare appears.
## Creeping darkness (Nightmare mode, during a lesson)
- Each error darkens the side edges by one step, over 1.2 seconds per step. 8 errors reach full strength.
- Full strength is the vignette corner the contrast test checks (`--shadow` at `--vignette-edge`). It only darkens.
- The side bands grow only in the side margins outside the content column, so they never cover the passage.
- The overhead light goes out with it: each step dims the light cone (down to 15% of its brightness) and narrows it (down to 40% of its width).
  - This is the one allowed exception to "nothing moves behind the passage while typing". The passage sits on an opaque panel, so its text and background never change; only the light around and behind the panel dims.
  - The light only ever gets dimmer, so page text only gains contrast. It comes back when the lesson ends.
- Under reduced motion each step appears at its final state. A new lesson starts with none.
## Blood (Nightmare mode only)
- Nightmare mode may use stylized blood as a visual effect: drips, splatters and smears.
- It may appear on headings, the autopsy report (summary) and toe tags (stage cards), most of all on a failed case (session).
- Haunted mode never shows blood.
- Stylized only. No wounds, bodies, body parts or realistic gore.
- Nothing appears behind the passage while typing.
- Blood is decoration only and hidden from screen readers.
  - It never carries text or meaning.
  - All text still meets 4.5:1 contrast against whatever is behind it, blood included.
- Blood is decoration, not a scare, so the Where and when rules for scares still apply to scares only.
- Any blood motion follows the Visual and Reduced motion rules above.
## Sound
- Separate from the visual.
- Off by default.
- Gain at most 0.25, with a fade-in.
- Only after a user gesture.
- All sounds share one master gain capped at 0.25. Their levels are shares of it, and the loudest mixes add up to at most 1, so the output never passes the cap.
- Ambient drone (both modes): on Home, in lessons and on the Autopsy screen. Low, slightly detuned oscillators (40 to 80 Hz) with overtones, so small speakers can play them, and low-passed noise with a slow 8-second swell. Fades in over 2 seconds. Ducks while the shriek plays.
- Heartbeat (Nightmare mode, during a lesson only): a lub-dub of two low thumps (a sine that drops fast from about 145 Hz to a 50 to 60 Hz body, plus a soft knock), from 60 bpm towards 120 bpm as live accuracy falls, easing tempo beat by beat. It stops when the case (session) ends.
- Shriek (the scare): the bundled clip, faded in, ducking the drone, faded out when the scare closes. Silent under reduced motion.
- Everything stops when the window loses focus, and carries on when it returns.

## Reduced motion
Under `prefers-reduced-motion`, use a static card with no sound.

## Dismissal
- Dismiss with Esc, Enter or click.
- Auto-dismiss at 2.5 seconds.
- Return focus to the Autopsy heading.
- Announce the text via `aria-live="polite"`.
