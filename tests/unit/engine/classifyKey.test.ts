import { describe, expect, it } from 'vitest';
import { classifyKey } from '../../../src/engine/classifyKey';
import type { KeyInput } from '../../../src/engine/types';

const key = (k: string, flags: Partial<KeyInput> = {}): KeyInput => ({
  type: 'key',
  key: k,
  timestamp: 0,
  repeat: false,
  isComposing: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...flags,
});

describe('classifyKey', () => {
  it.each(['repeat', 'isComposing', 'ctrlKey', 'metaKey', 'altKey'] as const)(
    'ignores the expected key when %s is set',
    (flag) => {
      expect(classifyKey(key('a', { [flag]: true }), 'a')).toBe('ignore');
    },
  );

  it.each(['Backspace', 'Enter', 'Shift', 'Tab', 'Dead', 'ArrowLeft', ''])('ignores the key value %j', (k) => {
    expect(classifyKey(key(k), 'a')).toBe('ignore');
  });

  it('marks an exact match as correct', () => {
    expect(classifyKey(key('a'), 'a')).toBe('correct');
    expect(classifyKey(key('~'), '~')).toBe('correct');
  });

  it('is case-sensitive', () => {
    expect(classifyKey(key('A'), 'a')).toBe('incorrect');
    expect(classifyKey(key('a'), 'A')).toBe('incorrect');
  });

  it('treats the space key as " "', () => {
    expect(classifyKey(key(' '), ' ')).toBe('correct');
    expect(classifyKey(key(' '), 'a')).toBe('incorrect');
    expect(classifyKey(key('a'), ' ')).toBe('incorrect');
  });

  it('marks a single non-ASCII character as incorrect', () => {
    expect(classifyKey(key('é'), 'e')).toBe('incorrect');
  });

  it('marks a single emoji (one code point, two UTF-16 units) as incorrect, not ignored', () => {
    expect(classifyKey(key('😀'), 'a')).toBe('incorrect');
  });
});
