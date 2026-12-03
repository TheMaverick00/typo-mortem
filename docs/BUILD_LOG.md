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
- State: (fill in) tests passing. Credits: about 205 in total. Group 14 alone cost about 43, because the chat had grown long. 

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

- Two more lean specs. Progress uses a storage adapter so loading and saving stay testable; corrupt or blocked storage falls back to defaults instead of crashing. Only lessons unlock stages; drills count for the coach but not for unlocks.
- The app flow runs on a pure reducer: App.tsx reads the clock and draws seeds, then passes them in as data, so the whole flow is unit-tested without a browser.
- From testing it myself: the autopsy named Semicolon as the cause of death with 0 misses. The weakness score includes slowness, so I had Kiro make the line say so ("No misses, but slow: 422 ms against a typical 250 ms").