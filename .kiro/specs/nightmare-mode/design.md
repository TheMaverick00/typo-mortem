# Design: nightmare-mode

## Overview
Everything lives in `src/ui`. The logic behind each effect is a pure module with unit and property tests; components only draw it, and CSS does the motion. All motion respects the global `prefers-reduced-motion` rule in `tokens.css`, so each effect's resting style is its final state. The rules are in scare-safety.md.

## Decisions
1. **One sound chain.** `createSoundEngine` builds sounds, then a `DynamicsCompressor` (threshold -3 dB, knee 6, ratio 8), then a `WaveShaper` hard limiter (identity curve from -1 to 1, oversampling off so it cannot overshoot), then the 0.25 master gain. The compressor's knee starts above the drone's level, so everyday sounds pass almost untouched. The shriek is boosted 3 times before the compressor; the limiter, not the mix, guarantees the cap (R2.1, R2.2).
2. **Sound on from the Nightmare click.** The engine is normally built on the first gesture after sound is turned on, which would miss the click that turns it on. `useSoundEngine` returns a `prime` function; App calls it inside the Nightmare click, creating the `AudioContext` during the gesture (R1.3).
3. **Errors from the snapshot, keystrokes from the session.** The lesson effects read the live snapshot's error count. Pop-ups roll on the snapshot's active typing time (one seeded roll per 2-second mark, so repeated snapshots change nothing), with the active times of recent wrong keys; peek-ins also step on each new wrong key. To spot a wrong key, the hook compares consecutive sessions: the cursor moving on is a correct key, a counted key that did not move it is a wrong one (R4.1).
4. **Fairness through the engine's own pause.** The mid-lesson scare reuses the engine's blur and focus events, so the clock and the stats need no new rule. Key listeners are off while it shows (R4.3).
5. **Two memories of past scares.** App keeps, in memory only, when the last scare of any kind began and when the last end-of-case scare began, and passes Lesson a `ScareClock` for the first. Pop-ups wait 20 seconds after any scare and stop for the last 10 characters; the end-of-case scare waits 30 seconds after the last end-of-case scare only, so pop-ups never hold it back (R4.2, R5.1).
6. **Seeded layouts.** Eyes, the scare's kind and the spiders' paths come from the lesson's seed (`textSeed` of the passage) and the coach's `createRng`, so they are the same for the same lesson and testable.
7. **Spiders avoid the passage geometrically.** `spiderPaths` reads the passage panel's screen rectangle when the scare starts, grows it by each spider's half-size plus 12 px, and only accepts waypoints and straight runs that miss it (Liang-Barsky clipping). A spider whose drawer is too close is left out (R4.5).
8. **Contrast is tested, not assumed.** `contrast.test.ts` reads the real tokens and checks every rot step (`--rot-blood`), the possessed key (`--key-blood`) and the blood under its label (R3.3, R3.4).

## Modules
| File | Responsibility | Requirements |
| --- | --- | --- |
| `src/ui/modeText.ts` | Mode descriptions and the Nightmare warning | R1.1, R1.2 |
| `src/ui/FirstRun.tsx`, `src/ui/Settings.tsx` | Show the description and warning | R1.1, R1.2 |
| `src/ui/SoundContext.tsx` | The sound engine's life, and `prime` | R1.3, R2.5 |
| `src/ui/scareSound.ts` | Sound chain, drone, heartbeat, whisper, creak, shriek | R2 |
| `src/ui/creepLevel.ts`, `src/ui/Creep.tsx` | Creeping darkness and the dimming light | R3.1 |
| `src/ui/eyeLayout.ts`, `src/ui/Eyes.tsx`, `src/ui/eyes.css` | Eyes in the dark | R3.2 |
| `src/ui/rot.ts`, `src/ui/TargetText.tsx` | Rotting text | R3.3 |
| `src/ui/possessedKeys.ts`, `src/ui/VirtualKeyboard.tsx` | Cracked, bleeding keys | R3.4 |
| `src/ui/coronerDecay.ts`, `src/ui/Coroner.tsx` | The Coroner's decay | R3.5 |
| `src/ui/midScareTrigger.ts` | Pop-up chance, trigger and pick; peek-in schedule; spider paths | R4.1, R4.2, R4.5, R4.8, R4.9 |
| `src/ui/useMidScare.ts` | Pop-ups' life (pause, slam and shriek, dismissal, focus) and peek-ins' life (breath, removal) | R4.3, R4.6 to R4.9 |
| `src/ui/MidScare.tsx`, `src/ui/midScare.css` | The six pop-ups | R4.5, R4.6 |
| `src/ui/PeekIn.tsx`, `src/ui/peek.css` | Peek-ins in the side margins | R4.8, R4.9 |
| `src/ui/scareState.ts`, `src/ui/NightmareScare.tsx`, `src/ui/nightmare.ts` | End-of-case scare and failed cases | R5 |
| `src/ui/Blood.tsx`, `src/ui/BloodFilter.tsx` | Stylized blood | R6.1 |

## Timings
| Effect | Motion |
| --- | --- |
| Creeping darkness | 1.2 s per error step |
| Eyes | open over 2.5 s, blink once every 10 to 14 s |
| Rotting text | 4 s per colour step |
| Possessed keys | cracks 1.5 s, blood 3 to 4 s, then still |
| Coroner decay | colour 3 s, new marks 2 s |
| Hand | drawer 140 ms, burst 170 ms, shake 320 ms |
| Spiders | 1.3 s skitter, staggered up to 300 ms |
| Mid-lesson scare | dismisses at 1.5 s |
| End-of-case scare | pause 800 to 1500 ms, dismisses at 2.5 s |

## Testing
- Property tests: the output cap, the limiter curve, error-sound alternation, eyes, rot, possessed keys, the Coroner's decay, the mid-lesson trigger (never in Haunted, never in the cooldown, correct keys never reset or trigger, scares on exactly the 3rd and 6th wrong key, at most 2 per lesson, both kinds in a lesson with two) and spiders never crossing the passage.
- Unit and render tests for every module above, and contrast tests for the new colours.
- Effects inside hooks (priming sound, the mid-lesson scare's timer and focus) are not covered by the static render tests and were checked by hand in the browser.
