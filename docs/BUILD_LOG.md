# Build log

Short notes on how Typo Mortem was built with Kiro. Newest at the bottom.

## Phase 0 and 1: steering and scaffold

- Wrote 8 steering files in .kiro/steering (product, tech, structure, quality, branding-and-ip, coach-voice, ui-design, scare-safety).
- Kiro showed a plan before scaffolding and asked before adding build tooling as dev dependencies, which matched the rule in tech.md.
- Deployed an empty page to Vercel.
- Credits used: about 1.6. 

## Phase 2: typing-engine spec (requirements)

- Kiro wrote requirements R1 to R7 from my EARS draft and asked 7 open questions instead of inventing rules.
- I asked Kiro to review the requirements for gaps. It found 17, including empty text, Unicode and zero elapsed time.
- Decisions I made: ASCII-only targets, accuracy over attempted positions, clock starts at the first keystroke, latency between correct keystrokes only.
- A gap I found myself: the autopsy needs errors per 5-second bucket, so I added an errorTimeline requirement.
- Credits used so far: about 2.4 in total.

## Phase 2: engine design and tasks

- Kiro generated design.md with correctness properties. I specified P1 to P4 and P13 to P15. Kiro added P5 to P12 and P16 to P18, and I made P18 optional because the source-scan test already covers determinism.
- Added purity guardrails: a separate tsconfig (tsconfig.engine.json) that type-checks src/engine without DOM types, and a test that scans the engine source and fails on Date.now, Math.random or React imports (comments are stripped first).
- Added a live-metrics requirement (R12) so the lesson screen can show WPM and accuracy mid-session. Accuracy is computed over attempted positions.
- tasks.md came out as 13 groups and 42 sub-tasks, with each property as its own task. I run the groups in batches and review the tests and the diff before every commit.
- Credits used so far: about 18 in total. 

## Phase 2: engine implementation (groups 1 to 9)

- Group 1 added the purity guards. Groups 2 to 4 added the types, the shared fast-check generators and target validation. Groups 5 to 9 added key classification, the clock, metrics, per-key stats and the error timeline.
- Kiro's generator self-test is not vacuous: when it deliberately broke the wrong-key generator, the test failed. Property P3 likewise failed when it deliberately broke the WPM function.
- My design decision: P12 only uses non-decreasing timestamps. The clamping rule stays, because the real input is performance.now(), which is monotonic. P13 and P16 still test decreasing timestamps.
- Surprise: a PowerShell command used to tick boxes in tasks.md corrupted its encoding (é became Ã©) and added byte-order marks to a few scaffold files. Kiro repaired tasks.md and now edits files only with its file tools. The tests passed the whole time, so only reading the diff caught it.
- A choice I accepted but find smelly: WPM is capped at Number.MAX_VALUE so a property over absurdly tiny durations holds. Constraining the generator would have been cleaner.
- State: 109 tests passing across 11 files. Credits used: about 12.4 for groups 2 to 4 and 13.4 for groups 5 to 9, so about 44 in total. 
## Phase 2: engine complete (groups 10 to 13)
- All required tasks done: 225 tests across 31 files. Kiro confirmed every property can fail by breaking the code on purpose (a manual form of mutation testing), then restoring it.
- Three edge cases (P12, R8.4, P16) involved timestamps going backwards, which real input can't produce. I made it one explicit input assumption in design.md instead of patching each case. For P16 I agreed to narrow a test because the removed case was impossible and the real guarantee was still covered.
- Credits: about 152 in total. Cost per prompt grew as the chat got longer, so I'm starting a new Kiro session for the next phase. 

## Phase 2: code walkthrough and input hardening (group 14)

- Instead of only reading the code, it probed the engine with a throwaway test and found real issues: an Infinity timestamp crashed getResult, NaN timestamps spread NaN into results, fractional timestamps (the real input) were untested, and very long texts slow down quadratically.
- Group 14 fixed them: events with non-finite timestamps are ignored, every timestamp is rounded to whole milliseconds, and targets are capped at 1000 characters. Kiro mutation-checked each fix, and design.md was brought back in line with the code.
- Limits I accepted and will document: US/UK QWERTY only, AltGr and Option characters ignored, Android virtual keyboards not supported, idle time while the window is focused still counts, and the purity scan has blind spots.
- I wrote one test myself, for the walkthrough example "hi", to check my own understanding.
- Credits: about 205 in total. Group 14 alone cost about 43, because the chat had grown long. 

## Decision: Costume Contest

- I switched my target category from Resurrection to Costume Contest. The brief asks for spooky design elements that enhance the app's function, which is exactly the autopsy metaphor. It also avoids the "typing tutors still exist" question.
- It's the same app with more atmosphere. To make time, I cut stage 4 and the progress chart, and brought the opt-in jumpscare back.
- Fallback: if the full loop isn't working on Vercel by Wednesday 18:00, I submit the same app under Resurrection.
- From here, each spec gets one lean prompt with my decisions included, and each phase gets a new Kiro session.

## Phase A: haunted direction and lesson screen

- Updated the steering: ui-design.md now sets a haunted-morgue direction where every spooky element explains a function, and a new ui-engine-boundary.md says the UI uses only the public engine API, takes timestamps from performance.now() and never mutates engine state.
- Built the lesson screen and virtual keyboard through plan-first chat rather than a spec, in 7 small commits. A reducer test freezes the session to prove the UI never mutates it.
- Reviewing Kiro's plan caught a "home-row" passage containing "for" (o and r are not home-row keys). Its own test hadn't checked the keys, so I asked for one that does.
- Accessibility choices: the heatmap uses a glow instead of a filled key, because a fill would only reach 2.5:1 contrast. Live stats aren't announced to screen readers, since four updates a second would be noise.

## Phase B: coach-engine spec

- First lean spec: requirements, design and tasks from one prompt with my decisions included, in 5 task groups. The purity rules now cover src/coach too, and the coach may import from the engine only through its public index.
- My decisions: mean latency is merged weighted by attempts (an accepted approximation, since the engine is frozen); latencies over 2000 ms are dropped at merge time so one long pause can't distort a key for good; new learners get untyped keys as drill targets.
- 600-word list, which I checked myself. Only 5 words fit the home row, so early drills use pseudo-words.
- Edge case Kiro handled: key names like __proto__ stay ordinary keys, so saved history survives JSON. The drill properties also passed one extra run of 20,000 cases.
- State: 506 tests passing. Credits: about 314 in total.

## Phases C and D: progress, curriculum, autopsy and the full loop

- Two more lean specs. Progress uses a storage adapter so loading and saving stay testable; corrupt or blocked storage falls back to defaults instead of crashing. Only lessons unlock stages; drills count for the coach but not for unlocks. (Later changed so drills count too; see "Fix: unlocking counts drills".)
- The app flow runs on a pure reducer: App.tsx reads the clock and draws seeds, then passes them in as data, so the whole flow is unit-tested without a browser.
- From testing it myself: the autopsy named Semicolon as the cause of death with 0 misses. The weakness score includes slowness, so I had Kiro make the line say so ("No misses, but slow: 422 ms against a typical 250 ms").

## Phase E: making it haunting (Costume Contest)

- First design pass: vignette, grain, fog, toe-tag stage cards, a paper "coroner's report" for the autopsy, and "The Coroner waits..." while the window loses focus (it explains why the clock paused). I looked at the screenshots honestly: it still read as a plain dark app.
- Second pass, after that critique: a Home scene with a wall of steel morgue drawers, each stage's toe tag hanging from a drawer handle and the current drawer open with cold light spilling out; an overhead light cone and stronger vignette; engraved-plate buttons; the Coroner as an original SVG ghost with 60 lines; and IM Fell English (OFL) for headings, downloaded by Kiro from the official google/fonts repository with its license.
- Kiro's contrast test reads the real colour tokens and checks text over every atmosphere layer at full strength. It forced a trade-off: the accent colour was lightened so the lighting could be stronger.
- Images: 9 images I generated with Google Gemini, converted to WebP (4.5 MB down to 1.2 MB) and credited in CREDITS.md.

## Nightmare mode

- Two modes chosen on first run: Haunted (atmosphere, calm enough to practise) and Nightmare (scary). I updated the steering first: stylized blood is allowed in Nightmare only, with no wounds, bodies or body parts, and never behind text.
- My product decision: in Nightmare mode, any case under 100% accuracy counts as failed and triggers the scare (the ghost face with a shriek), with a 30-second cooldown so scares never fire back to back.
- Shriek: a recorded clip, first from Pixabay, later replaced by a CC0 recording from Freesound so the repo can carry it freely. The volume is capped at 0.25 with an 80 ms fade-in, so it startles without hurting ears.
- Dread before the scare: the vignette closes in with each error, a random silent pause comes before the face appears, and the Coroner gets a sinister line set. A synthesized ambient drone plays in both modes and a heartbeat in Nightmare, both with no audio files.
- User test: I let someone who hadn't seen the app try it without warning. It wasn't scary. The likely cause: sound was off by default, so the scares were mostly silent. Next: Nightmare turns sound on with a warning, plus scares during typing (eyes in the dark, rotting typed text, a cracked keyboard).

## Kiro hooks

- related-tests-on-save: saving a file in the engine, coach, curriculum or storage folders runs only the tests that depend on it (for metrics.ts, 32 of 125 test files in about 4 seconds) and reports failures in chat. It stays quiet when everything passes.

## Nightmare mode, round two: scary during typing

- Changes after the user test: choosing Nightmare on the first-run screen now turns sound on (the click counts as the user gesture browsers require), with the warning "Best with headphones. Contains sudden loud sounds, blood and spiders." Haunted mode still started silent at this point; later, sound became on by default in both modes.
- Loudness: the shriek is boosted, then passes through a compressor and a hard limiter before the 0.25 master gain, so it sounds much louder but the output can never exceed the cap. A property test checks that the limited signal never exceeds 1.
- Scares during typing, in Nightmare only: eyes slowly open in the dark side margins as errors pile up; typed characters rot toward blood red behind the cursor (the text still to type is never touched); keys you miss crack and bleed on the on-screen keyboard; a synthesized whisper or creak plays on each error; and the Coroner decays through three stages as accuracy drops.
- I rewrote scare-safety.md around five non-negotiable rules: nothing flashes, volume never exceeds the cap, Nightmare stays opt-in with a warning, the passage stays fully readable, and reduced motion is respected. Everything else was loosened for Nightmare mode.
- Mid-lesson jumpscare: every 3 wrong keys (not necessarily in a row; it started as 3 in a row) trigger a pale hand bursting from a morgue drawer or spiders pouring out of it. The first is picked from the lesson's seed and the second is always the other one. It waits 15 seconds after any scare, at most 2 per lesson, and the end-of-case scare waits 30 seconds after any scare. To keep the stats fair, the UI sends the engine a blur event when the scare starts and a focus event when it ends, so scare time is excluded from the clock, and keys pressed in shock are never recorded. This reused a rule the engine already had for leaving the window. (Later replaced by random pop-ups; see round three.)
- Images for the hand and the spiders: generated with Google Gemini, converted to WebP and credited in CREDITS.md.
- Retested: much scarier now.

## Accessibility audit and README

- Kiro ran the audit as three parallel read-only reviews: keyboard, focus and screen-reader announcements; contrast; and motion, flashing and layout at 360 px wide. It measured contrast from real rendered pages in a headless browser rather than estimating it, and confirmed the working tree was unchanged afterwards.
- Keyboard-only use and focus were correct on every screen, including every way out of both scares.
- It found one critical problem the tests had missed: in Nightmare lessons, a key missed earlier faded its blood tint over 2 seconds, so when it became the next key its highlight was unreadable for about a second. That broke one of my non-negotiable rules. The fix draws the blood as a separate layer that hides on the next key.
- It also found a heatmap number at 4.11:1 (a neighbouring key's glow painted behind it), notices screen readers might never announce, a cut-off Backspace label on phones, and a sudden dark-to-bright jump when the scare closed (now a 400 ms fade). I fixed those plus six small items, and skipped the latent and cosmetic ones to protect time.
- README written for judges: the two modes and the Nightmare content warning, how to run and test, how Kiro was used (specs, steering, hooks), the safety rules, privacy, known limits and credits.
- Before submission, Kiro searched the repo for third-party names, secrets, TODOs, console warnings and credit gaps. The one real risk was the Pixabay shriek, whose licence forbids redistributing it on its own, and the repo hands out the raw file. I replaced it with a CC0 recording from Freesound.

## Nightmare mode, round three: random pop-ups and peek-ins

- The wrong-key trigger had become predictable: three mistakes, then a scare. I replaced it with a seeded random roll every 2 seconds of active typing: a 3% chance, plus 4% for each wrong key in the last 10 seconds, capped at 40%. Sloppy typing makes pop-ups more likely, but you can never count down to one.
- Limits: none in the first 5 seconds, none within 20 seconds of any scare, at most 3 per lesson. The pure trigger has property tests for each rule, plus one that more recent errors never lower the chance.
- Pop-ups now come from a pool of six, never the same one twice in a row: the hand, the spiders, and four new images (a corpse sitting up under a sheet, a face screaming behind glass, a crawling figure, a cracked doll). A door slam plays together with the shriek, through the same limiter, so the volume cap still holds.
- Peek-ins: every 15 to 35 seconds of typing, and sometimes after an error, a decayed face or a hand in a drawer slides into the side margin for about a second, with a breath. They never cover text and don't pause the clock, so they add dread without costing anything. On phones there is no margin, so there are none.
- The new images had problems Kiro caught before using them: the file names didn't match the pictures, one had a white frame and one a bright background that would have shown as a flash. It renamed them by content, cropped and darkened them, and faded every edge to black so they blend into the dark page.
- Two of the images broke my own content rule ("no bodies"), so I relaxed it on purpose: stylized horror figures are allowed, wounds and gore still are not.
- Sounds: a breath and a door slam, both CC0 from Freesound, shipped as WAV because there was no MP3 encoder and the rules say no new tools without asking.

- 1,100 tests in total: 975 unit and render tests and 125 property-based tests.
## Fix: unlocking counts drills
- Playing it, I passed a lesson, took the prescribed drill, passed again and stage 2 stayed locked. The unlock rule only looked at lessons, so the obvious path on the Autopsy screen (Start prescribed drill) never unlocked anything, and nothing said so.
- Now a stage's last 2 results, lessons or drills, must both reach its thresholds. A drill counts for the stage it was prescribed from, and a failed drill among the last 2 blocks the unlock just like a failed lesson. The locked toe tag (stage card) says "lessons or drills".
- The property test "drills never unlock" became "drills count exactly like lessons": relabelling any results as lessons or drills never changes the unlocked stage.
- Still 1,106 tests.
