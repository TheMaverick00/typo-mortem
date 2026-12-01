import { describe, expect, it } from 'vitest';
import { MAX_TARGET_LENGTH, validateTarget } from '../../../src/engine/validateTarget';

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

  it('limits targets to 1000 characters', () => {
    expect(MAX_TARGET_LENGTH).toBe(1000);
  });

  it('accepts exactly 1000 characters', () => {
    expect(validateTarget('a'.repeat(1000))).toEqual({ ok: true });
  });

  it.each([1001, 1500, 100_000])('rejects %d characters as too long', (n) => {
    expect(validateTarget('a'.repeat(n))).toEqual({ ok: false, error: 'too-long' });
  });

  it('reports too-long before an invalid character', () => {
    expect(validateTarget('\n' + 'a'.repeat(1000))).toEqual({ ok: false, error: 'too-long' });
  });

  it('still reports an invalid character in a text of exactly 1000 characters', () => {
    expect(validateTarget('a'.repeat(999) + '\t')).toEqual({ ok: false, error: 'invalid-character', index: 999 });
  });

  it('still reports empty text as empty', () => {
    expect(validateTarget('')).toEqual({ ok: false, error: 'empty' });
  });
});
