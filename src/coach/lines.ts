// The Coroner's (coach's) speech-bubble lines, 6 per situation. They follow coach-voice.md:
// dry, warm, short, no gore, never shaming, and every themed word is paired with its plain word.
import { createRng, pick } from './random';

export const HOME_SITUATIONS = ['home-first-visit', 'home-returning', 'home-new-stage', 'home-all-open'] as const;

export const AUTOPSY_SITUATIONS = [
  'autopsy-unlocked',
  'autopsy-clean',
  'autopsy-slow-key',
  'autopsy-light-errors',
  'autopsy-heavy-errors',
  'autopsy-drill-done',
] as const;

export type HomeSituation = (typeof HOME_SITUATIONS)[number];
export type AutopsySituation = (typeof AUTOPSY_SITUATIONS)[number];
export type Situation = HomeSituation | AutopsySituation;

/** How the Coroner looks while saying a line. Alarmed is mild surprise, never anger. */
export type Mood = 'calm' | 'alarmed';

export const LINES: Readonly<Record<Situation, readonly string[]>> = {
  'home-first-visit': [
    "Welcome in. I'm the Coroner (coach).",
    'Fresh arrival. Start with the first toe tag (stage card).',
    'Nothing on file yet. Your first case (session) awaits.',
    "Quiet down here. Let's open a case (session).",
    'I study typing, not people. Pick a stage.',
    'Hands on the home row. The rest follows.',
  ],
  'home-returning': [
    'Back again. The drawers (stages) missed you.',
    'Welcome back. Another case (session)?',
    'Your file is open. Pick up where you left off.',
    "Steady hands today? Let's find out.",
    "The kettle's cold, but the keys are warm.",
    'Good to see you. Choose a stage.',
  ],
  'home-new-stage': [
    'A new drawer (stage) is open. Have a look.',
    'Fresh keys on a new toe tag (stage card).',
    'You earned a new stage. Go gently.',
    'New stage unlocked. The new keys are waiting.',
    'Another drawer (stage) slides open. Your doing.',
    'New keys today. Slow is fine.',
  ],
  'home-all-open': [
    'Every drawer (stage) is open. Practise what you like.',
    'All stages unlocked. Now we polish.',
    'Nothing left locked. Speed comes with calm.',
    'The whole morgue (home) is yours.',
    'All toe tags (stage cards) are open. Revisit any.',
    "You've opened every drawer (stage). Keep the habit.",
  ],
  'autopsy-unlocked': [
    'Case (session) closed. A new stage is unlocked.',
    'That did it. A new drawer (stage) is open.',
    'Fine work. The next stage awaits.',
    "Unlocked. I'll fetch the new toe tag (stage card).",
    'A promotion of sorts. New keys ahead.',
    'Signed off. On to the next stage.',
  ],
  'autopsy-clean': [
    'A clean case (session). Nothing to find.',
    "No errors. I'll file this one quickly.",
    'Spotless. I almost feel unneeded.',
    'Clean hands, clean report.',
    'Not a single miss. Well typed.',
    'Nothing for my notes. Lovely.',
  ],
  'autopsy-slow-key': [
    'No misses. One key was slow: the cause of death (weakest key).',
    'Accurate, but one key dragged.',
    'Right keys, one a little late.',
    'One key took its time. The prescription (next drill) helps.',
    'Clean, if unhurried on one key.',
    'Speed will come. One key needs practice.',
  ],
  'autopsy-light-errors': [
    'A few slips. Nothing serious.',
    'Minor findings. Treatable.',
    'Small errors. The prescription (next drill) covers them.',
    'Mostly healthy. A key or two to watch.',
    "A few misses. That's how practice looks.",
    'Good case (session). Small notes only.',
  ],
  'autopsy-heavy-errors': [
    "Oh, a busy case (session). Let's slow down a little.",
    'Quite a few slips. Slower is faster here.',
    'My glasses fogged. Try a gentler pace.',
    'Lots to note. The prescription (next drill) will help.',
    'A rough patch. Everyone has them.',
    "Accuracy first, speed later. You'll get there.",
  ],
  'autopsy-drill-done': [
    "Prescription (next drill) taken. Let's see how it worked.",
    'Drill done. Those keys got some attention.',
    'Treatment complete. Check the prognosis (trend).',
    'Good. A dose of practice, on schedule.',
    'Drill finished. Repeat it if a key still lags.',
    "That's the treatment. Back to the stages when ready.",
  ],
};

/** The Coroner's mood for a situation: alarmed only for a case with many errors. */
export function moodFor(situation: Situation): Mood {
  return situation === 'autopsy-heavy-errors' ? 'alarmed' : 'calm';
}

/** One line for the situation. The same seed always gives the same line. */
export function pickLine(situation: Situation, seed: number): string {
  return pick(createRng(seed), LINES[situation]);
}
