import type { Mode } from '../curriculum';

/** The two modes, in the order they are offered, with plain descriptions. */
export const MODE_OPTIONS: readonly { readonly mode: Mode; readonly name: string; readonly description: string }[] = [
  { mode: 'haunted', name: 'Haunted', description: 'The spooky look, no scares.' },
  {
    mode: 'nightmare',
    name: 'Nightmare',
    description: 'Adds a short opt-in scare on the autopsy report (summary). Never during a lesson.',
  },
];
