# Typo Mortem

A haunted typing tutor where every spooky element is feedback. After every case (session), a ghost coach called the Coroner performs an autopsy report (summary): he finds your cause of death (weakest key), shows it on a glowing keyboard heatmap and writes your prescription (next drill).

Built with Kiro for the Kiroween 2026 hackathon.

**Live:** https://typo-mortem.vercel.app/

| Home | Lesson | Autopsy |
| --- | --- | --- |
| ![The Morgue (home): stage toe tags hanging from morgue drawers](docs/screenshots/home.png) | ![A lesson in Nightmare mode](docs/screenshots/lesson.png) | ![The autopsy report (summary) with the weakness heatmap](docs/screenshots/autopsy.png) |

## The core loop

1. Pick a stage on the Morgue (home).
2. Type a lesson.
3. Read the autopsy report (summary): vital signs (WPM, accuracy, errors, duration), time of death (worst 5 seconds), cause of death (weakest key), prognosis (trend over your last 5 lessons) and a heatmap of your weak keys.
4. Take the prescription (next drill), built from your weakest keys.

Every themed term is shown next to its plain term, and each spooky element explains your typing:

Spooky element : What it tells you 
---------------------------

Toe tags : Stage cards\
Glowing keys : Weakness heatmap\
The Coroner : Your coach\
Creeping darkness and eyes in the dark (Nightmare) : Errors building up\
Rotting typed text (Nightmare) : How far behind the cursor a letter is\
Cracked, bleeding keys (Nightmare) : Keys you missed this case\
The Coroner's decaying face (Nightmare) : Live accuracy dropping\
Heartbeat, whispers and creaks (Nightmare) : Live accuracy, and each new error\
The pop-ups (Nightmare) : Random, but more likely after recent errors\
Peek-ins (Nightmare) : Atmosphere while you type, sometimes after an error\
The end-of-case scare (Nightmare) : A case under 100%

## Two modes

You choose a mode the first time you open the app, and you can change it in Settings.

- **Haunted** is for practice: the morgue atmosphere and an ambient drone, with no scares and no blood.
- **Nightmare** is opt-in and genuinely scary.
  > **Content warning:** sudden loud sounds, blood and spiders. Best with headphones.

  On top of Haunted, Nightmare adds:
  - stylized blood (drips, splatters and smears, never over text);
  - effects during typing, driven by your errors and live accuracy;
  - mid-lesson pop-ups at random but seeded moments, even when you type perfectly (the first comes 6 to 14 seconds in), and more likely the more wrong keys you made in the last 10 seconds: a pale hand bursting from a morgue drawer, spiders pouring out of one, a corpse sitting up, a face screaming behind glass, a crawling figure or a cracked doll, never the same one twice in a row. None in the first 5 seconds, at most 3 per lesson, and at least 20 seconds after any scare. The clock pauses for them, and keys pressed in shock are not recorded;
  - peek-ins: every 15 to 35 seconds of typing, and sometimes after an error, a face or a hand slides into the screen's side margin for about a second, with a breath. They never cover what you are typing, don't pause the clock, and don't show on narrow screens;
  - an end-of-case scare when a case is under 100% accuracy, at least 30 seconds after the last one. Pop-ups stop for the last 10 characters of a lesson and never hold it back.

Sound is on by default in both modes and starts with your first click, as browsers require. Settings can turn it off.

## Run it locally

You need Node.js and npm.

```sh
npm install
npm run dev          # start the dev server
npm test -- --run    # run the tests once
npm run typecheck    # strict TypeScript checks
npm run build        # production build in dist/
```

## Project structure

```
src/
  engine/       Typing engine: sessions, keystroke classification, the clock, metrics. Pure TypeScript.
  coach/        The Coroner: weakness scores, the autopsy, drills, lines. Pure TypeScript.
  curriculum/   Stages, lesson generation, unlock rules and progress.
  storage/      Saving and loading progress. The only code that touches localStorage.
  ui/           React screens, components, CSS and the Web Audio sound engine.
tests/
  unit/         Unit and render tests.
  properties/   Property-based tests with fast-check.
```

`src/engine` and `src/coach` never import React; a test scans the source to enforce this, and to check that the UI reaches the other layers only through their index files.

## How Kiro was used

- **[Specs](.kiro/specs)**: each part was planned as requirements, design and tasks before it was built: [typing-engine](.kiro/specs/typing-engine), [coach-engine](.kiro/specs/coach-engine), [progress-and-curriculum](.kiro/specs/progress-and-curriculum), [autopsy-and-flow](.kiro/specs/autopsy-and-flow) and [nightmare-mode](.kiro/specs/nightmare-mode). The designs name the invariants that matter, and those became property-based tests with fast-check: for example, accuracy stays between 0 and 100, a perfect run has no errors, saved progress loads back unchanged, loading corrupt data never throws, drills only use allowed keys, and mid-lesson pop-ups never come in Haunted mode, in the first 5 seconds, within their cooldown or more than 3 times a lesson, and more recent errors never lower their chance. At the time of writing there are 1,106 tests in 136 files, 59 of them property-test files.
- **[Steering](.kiro/steering)**: the rules Kiro follows on every change. They cover the product and its themed vocabulary, the tech stack, folder structure, quality bar, branding and IP, the UI design tokens, the Coroner's voice, and [scare-safety.md](.kiro/steering/scare-safety.md), which sets the limits for every scare.
- **[Hooks](.kiro/hooks)**: saving an engine, coach, curriculum or storage file runs only the tests related to it and reports failures in chat. Saving course content (stages, words or the Coroner's lines) runs content checks for duplicate words and lines and for stage thresholds that go the wrong way.

The build log in [docs/BUILD_LOG.md](docs/BUILD_LOG.md) records the decisions along the way.

## Accessibility and safety

The five non-negotiable rules from [scare-safety.md](.kiro/steering/scare-safety.md):

1. Nothing flashes or strobes: no more than 3 flashes in any second, and no rapid light and dark alternation.
2. Output volume never exceeds the 0.25 master gain. Every sound goes through a compressor and a hard limiter before it, so the shriek can sound loud without passing the cap.
3. Nightmare is opt-in only, with the content warning on the first-run screen.
4. While you are typing, the passage, the current character and the next-key highlight stay fully readable. A mid-lesson scare may cover them only while it pauses the clock and blocks keys.
5. Under `prefers-reduced-motion`, everything still appears, but still: each effect shows its final state, and the scares become still images.

Also:

- **Keyboard only:** every screen, including the scares and the reset dialog, works without a mouse. Focus moves to each new screen's heading and returns to it after every scare, and every control shows a visible focus ring.
- **Screen readers:** decoration is hidden from them; notices and scares are announced through polite live regions.
- **Contrast:** a test reads the real colour tokens and checks text at 4.5:1 against the main backgrounds: the page with every atmosphere layer at full strength, panels, the report paper, buttons, rotting text at every step, cracked keys, the blood under key labels and heatmap numbers beside a glowing key.

## Privacy

No account, no login and no backend. All data stays in your browser (localStorage), and the app makes no network calls while you use it. Settings can erase your records.

## Known limits

- The on-screen keyboard is US QWERTY. The lessons only use letters, `;` and space, which sit in the same places on US and UK QWERTY.
- A physical keyboard is needed; touch-only devices see "Best on a physical keyboard".
- Keys typed with AltGr (or Ctrl, Alt or Cmd) are ignored.
- The clock pauses only when the window loses focus, so idle time with the window focused still counts.

## Credits

- **Font:** IM Fell English by Igino Marini, under the SIL Open Font License 1.1, self-hosted.
- **Images:** generated with Google Gemini by the author.
- **Sound:** the shriek is "Horror Scream" by DavidJohnson2019 on Freesound, released under CC0. The breath with each peek-in is "Breath human Sci2.wav" by cidchili, and the door slam with each pop-up is "Door slam" by saha213131, both on Freesound under CC0. The drone, heartbeat, whispers and creaks are synthesized in the browser with Web Audio.

Full details are in [CREDITS.md](CREDITS.md).

## License

MIT. See [LICENSE](LICENSE).
