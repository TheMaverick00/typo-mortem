---
inclusion: auto
name: scare-safety
description: Rules for jumpscare effects covering accessibility, sound, flashing and timing
---

# Scare safety

## Where and when
- Scares only on the Autopsy screen, never during a lesson.
- Opt-in only.

## Visual
- Max animation 1.2 seconds.
- No more than 3 flashes in any second, and no strobing.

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
