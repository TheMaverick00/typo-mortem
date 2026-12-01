import type { TargetError } from './types';

const PRINTABLE_MIN = 0x20;
const PRINTABLE_MAX = 0x7e;

/** The longest target text the engine accepts, in characters. */
export const MAX_TARGET_LENGTH = 1000;

/**
 * Checks that a target text is non-empty printable ASCII (U+0020 to U+007E) of at most
 * 1000 characters. The length is checked before the characters, so an over-long text
 * reports 'too-long' even if it also contains an invalid character.
 * For an invalid character, `index` is its UTF-16 index in the string.
 */
export function validateTarget(target: string): { readonly ok: true } | TargetError {
  if (target.length === 0) return { ok: false, error: 'empty' };
  if (target.length > MAX_TARGET_LENGTH) return { ok: false, error: 'too-long' };
  for (let i = 0; i < target.length; i++) {
    const code = target.charCodeAt(i);
    if (code < PRINTABLE_MIN || code > PRINTABLE_MAX) {
      return { ok: false, error: 'invalid-character', index: i };
    }
  }
  return { ok: true };
}
