---
inclusion: auto
name: scare-safety
description: Rules for jumpscare effects covering accessibility, sound, flashing and timing
---

# Scare safety

## Where and when
- Scares only on the Autopsy screen, never during a lesson.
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
- The scare plays on every failed case, as the Autopsy screen opens and before the autopsy report (summary) shows.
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

## Reduced motion
Under `prefers-reduced-motion`, use a static card with no sound.

## Dismissal
- Dismiss with Esc, Enter or click.
- Auto-dismiss at 2.5 seconds.
- Return focus to the Autopsy heading.
- Announce the text via `aria-live="polite"`.
