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

/** Which line set the Coroner speaks from: Haunted (dry and warm) or Nightmare (sinister). */
export type Voice = 'haunted' | 'nightmare';

/**
 * Nightmare mode's lines: creepy and cold, but never insulting. Same rules as LINES: short,
 * themed words paired with plain words, no wounds or bodies, never shaming the learner.
 */
export const NIGHTMARE_LINES: Readonly<Record<Situation, readonly string[]>> = {
  'home-first-visit': [
    'Something has been waiting for you. Pick a stage.',
    'A new arrival. Pick a toe tag (stage card) before the lights go.',
    'So quiet down here. Your first case (session) breaks the silence.',
    "I'm the Coroner (coach). I kept a light on for you.",
    'Something stirs in the dark. Best start typing.',
    "Welcome. Don't mind the cold; it follows me.",
  ],
  'home-returning': [
    'You came back. They always come back.',
    'The shadows whispered your name all night.',
    'Back for another case (session)? The cold missed you.',
    'I left the lights low. Pick a stage.',
    'The keys remember your fingers. Shall we?',
    'Something moved in the dark while you were gone.',
  ],
  'home-new-stage': [
    'A new drawer (stage) creaked open on its own.',
    'Fresh keys wait behind a new toe tag (stage card).',
    'You unsealed a new stage. It has been waiting.',
    'New keys stir in the dark. Go gently.',
    "Another drawer (stage) slid open. I didn't touch it.",
    'New stage unlocked. Something inside is listening.',
  ],
  'home-all-open': [
    'Every drawer (stage) stands open. Nothing left to hide.',
    'All stages unlocked. The morgue (home) is quiet for you.',
    'No locks left. Only practice, and the cold.',
    'All toe tags (stage cards) are open. Visit any, if you dare.',
    'The whole morgue (home) answers to you now.',
    'Every stage is open. The shadows bow to you.',
  ],
  'autopsy-unlocked': [
    'Case (session) closed. A new drawer (stage) has opened.',
    'Well typed. Something new stirs in the next stage.',
    "A new stage unlocked. It knows you're coming.",
    'Signed and sealed. The next stage is open.',
    'You earned the next stage. It was getting restless.',
    "Unlocked. I'll light a candle by the new toe tag (stage card).",
  ],
  'autopsy-clean': [
    'Not a single miss. The shadows are disappointed.',
    'A clean case (session). Even the cold is impressed.',
    'Spotless. My notebook stays empty.',
    'No errors. The lights stayed on for you.',
    'Perfect. The silence down here is almost proud.',
    "Nothing to find. I'll file this one in the dark.",
  ],
  'autopsy-slow-key': [
    'No misses. One key lingered, like a cold draught.',
    'Accurate, but one key crept along in the dark.',
    'Right keys, one late. The cause of death (weakest key) is noted.',
    'One key hesitated. Practice will light its way.',
    'Clean, but one key took its time in the cold.',
    'One slow key. The prescription (next drill) will wake it.',
  ],
  'autopsy-light-errors': [
    "A few slips. The lights flickered, that's all.",
    'Minor findings. Nothing the dark can keep.',
    'Small errors. The prescription (next drill) will see to them.',
    'A key or two went cold. Treatable.',
    'A few misses. The shadows stirred, then settled.',
    'A good case (session). Only a whisper of trouble.',
  ],
  'autopsy-heavy-errors': [
    "The lights dimmed with every slip. Slow down; I'll wait.",
    'So many slips. The cold got into the keys.',
    'A busy case (session). Take a breath; the dark can wait.',
    'Lots to note. The prescription (next drill) will steady you.',
    'The shadows grew loud. Slower is safer here.',
    "Accuracy first. The night is long, and I'm patient.",
  ],
  'autopsy-drill-done': [
    "Prescription (next drill) taken. Let's see if it worked.",
    'Drill done. The weak keys sleep a little easier.',
    'Treatment complete. The prognosis (trend) waits in the dark.',
    'Another dose of practice. The cold retreats a step.',
    "Drill finished. If a key still lags, I'll be here.",
    "That's the treatment. The stages are waiting.",
  ],
};
/** The Coroner's mood for a situation: alarmed only for a case with many errors. */
export function moodFor(situation: Situation): Mood {
  return situation === 'autopsy-heavy-errors' ? 'alarmed' : 'calm';
}

/** One line for the situation, from the voice's set. The same seed always gives the same line. */
export function pickLine(situation: Situation, seed: number, voice: Voice = 'haunted'): string {
  const set = voice === 'nightmare' ? NIGHTMARE_LINES : LINES;
  return pick(createRng(seed), set[situation]);
}
