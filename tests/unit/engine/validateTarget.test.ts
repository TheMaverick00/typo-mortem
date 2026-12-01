import { describe, expect, it } from 'vitest';
import { validateTarget } from '../../../src/engine/validateTarget';

describe('validateTarget', () => {
  it('rejects empty text', () => {
    expect(validateTarget('')).toEqual({ ok: false, error: 'empty' });
  });

  it.each([
    ['a single space (U+0020, lowest printable)', ' '],
    ['a tilde (U+007E, highest printable)', '~'],
    ['a sentence with punctuation and digits', 'The quick brown fox, 42 times!'],
    ['every printable ASCII character', Array.from({ length: 95 }, (_, i) => String.fromCharCode(0x20 + i)).join('')],
  ])('accepts %s', (_name, target) => {
    expect(validateTarget(target)).toEqual({ ok: true });
  });

  it.each([
    ['a newline', '\n'],
    ['a tab', '\t'],
    ['U+001F, just below space', '\u001f'],
    ['DEL (U+007F), just above tilde', '\u007f'],
    ['é', 'é'],
    ['an emoji', '😀'],
  ])('rejects %s at index 0', (_name, target) => {
    expect(validateTarget(target)).toEqual({ ok: false, error: 'invalid-character', index: 0 });
  });

  it('reports the index of the first invalid character', () => {
    expect(validateTarget('abc\tdé')).toEqual({ ok: false, error: 'invalid-character', index: 3 });
    expect(validateTarget('café\n')).toEqual({ ok: false, error: 'invalid-character', index: 3 });
    expect(validateTarget('hi 😀')).toEqual({ ok: false, error: 'invalid-character', index: 3 });
  });
});
