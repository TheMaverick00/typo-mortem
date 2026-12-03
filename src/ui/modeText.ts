import type { Mode } from '../curriculum';

/** The two modes, in the order they are offered, with plain descriptions. */
export const MODE_OPTIONS: readonly { readonly mode: Mode; readonly name: string; readonly description: string }[] = [
  { mode: 'haunted', name: 'Haunted', description: 'The spooky look, no scares.' },
  {
    mode: 'nightmare',
    name: 'Nightmare',
    description: "Adds blood and a short scare when a case (session) isn't perfect. Never during a lesson.",
  },
];
