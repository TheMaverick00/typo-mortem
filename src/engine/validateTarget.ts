import type { TargetError } from './types';

const PRINTABLE_MIN = 0x20;
const PRINTABLE_MAX = 0x7e;

/**
 * Checks that a target text is non-empty printable ASCII (U+0020 to U+007E).
 * For an invalid character, `index` is its UTF-16 index in the string.
 */
export function validateTarget(target: string): { readonly ok: true } | TargetError {
  if (target.length === 0) return { ok: false, error: 'empty' };
  for (let i = 0; i < target.length; i++) {
    const code = target.charCodeAt(i);
    if (code < PRINTABLE_MIN || code > PRINTABLE_MAX) {
      return { ok: false, error: 'invalid-character', index: i };
    }
  }
  return { ok: true };
}
