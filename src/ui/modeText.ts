import type { Mode } from '../curriculum';

/** Shown with the Nightmare choice, wherever it is offered (scare-safety.md). */
export const NIGHTMARE_WARNING = 'Best with headphones. Contains sudden loud sounds, blood and spiders.';

export type ModeOption = {
  readonly mode: Mode;
  readonly name: string;
  readonly description: string;
  /** A warning shown and read out with the choice. */
  readonly warning?: string;
};

/** The two modes, in the order they are offered, with plain descriptions. */
export const MODE_OPTIONS: readonly ModeOption[] = [
  { mode: 'haunted', name: 'Haunted', description: 'The spooky look, no scares.' },
  {
    mode: 'nightmare',
    name: 'Nightmare',
    description:
      "Adds blood, sounds and a short scare when a case (session) isn't perfect. The scare never comes during a lesson.",
    warning: NIGHTMARE_WARNING,
  },
];