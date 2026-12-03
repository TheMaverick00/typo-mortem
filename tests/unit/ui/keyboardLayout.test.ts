import { describe, expect, it } from 'vitest';
import { highlightedKeys, keyFor, keyName, QWERTY_ROWS } from '../../../src/ui/keyboardLayout';

describe('QWERTY_ROWS', () => {
  it('has five rows in US order', () => {
    const letters = QWERTY_ROWS.map((r) => r.filter((k) => /^[a-z]$/.test(k.id)).map((k) => k.id).join(''));
    expect(letters).toEqual(['', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', '']);
  });

  it('gives every key a unique id and a non-empty name', () => {
    const keys = QWERTY_ROWS.flat();
    expect(new Set(keys.map((k) => k.id)).size).toBe(keys.length);
    for (const k of keys) expect(k.name.length).toBeGreaterThan(0);
  });

  it('names symbol keys in words', () => {
    expect(keyFor(';')).toEqual({ id: ';', shift: false });
    expect(QWERTY_ROWS.flat().find((k) => k.id === ';')?.name).toBe('Semicolon');
  });

  it('covers every printable ASCII character', () => {
    for (let c = 0x20; c <= 0x7e; c++) expect(keyFor(String.fromCharCode(c))).not.toBeNull();
  });
});

describe('keyFor', () => {
  it('finds lowercase letters without Shift', () => {
    expect(keyFor('f')).toEqual({ id: 'f', shift: false });
  });

  it('finds uppercase letters and shifted symbols with Shift', () => {
    expect(keyFor('F')).toEqual({ id: 'f', shift: true });
    expect(keyFor(':')).toEqual({ id: ';', shift: true });
  });

  it('finds Space', () => {
    expect(keyFor(' ')).toEqual({ id: ' ', shift: false });
  });

  it('returns null for characters not on the layout', () => {
    expect(keyFor('é')).toBeNull();
    expect(keyFor('')).toBeNull();
  });
});

describe('keyName', () => {
  it('names letters by their key in either case', () => {
    expect(keyName('f')).toBe('F');
    expect(keyName('F')).toBe('F');
  });

  it('names symbols and Space in words', () => {
    expect(keyName(';')).toBe('Semicolon');
    expect(keyName(' ')).toBe('Space');
    expect(keyName('1')).toBe('1');
  });

  it('names other shifted characters and unknown characters by themselves', () => {
    expect(keyName(':')).toBe(':');
    expect(keyName('!')).toBe('!');
    expect(keyName('é')).toBe('é');
  });
});

describe('highlightedKeys', () => {
  it('highlights only the key for an unshifted character', () => {
    expect([...highlightedKeys('j')]).toEqual(['j']);
  });

  it('adds both Shift keys for a shifted character', () => {
    expect([...highlightedKeys('J')].sort()).toEqual(['ShiftLeft', 'ShiftRight', 'j']);
  });

  it('highlights nothing when there is no next character', () => {
    expect(highlightedKeys(undefined).size).toBe(0);
  });
});
