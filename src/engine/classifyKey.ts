import type { KeyInput } from './types';

export type KeyClass = 'ignore' | 'correct' | 'incorrect';

/**
 * Decides how a key event counts against the expected character.
 * - ignore: key repeat, IME composition, Ctrl, Meta or Alt held, or a key value
 *   that is not exactly one code point (Backspace, Enter, Shift, ...).
 * - correct: the key equals the expected character exactly (case-sensitive; space is " ").
 * - incorrect: any other single character, including non-ASCII ones.
 */
export function classifyKey(event: KeyInput, expected: string): KeyClass {
  if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
    return 'ignore';
  }
  if ([...event.key].length !== 1) return 'ignore';
  return event.key === expected ? 'correct' : 'incorrect';
}
