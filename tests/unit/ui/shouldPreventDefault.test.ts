import { describe, expect, it } from 'vitest';
import { shouldPreventDefault } from '../../../src/ui/shouldPreventDefault';

const plain = (key: string) => ({ key, ctrlKey: false, altKey: false, metaKey: false });

describe('shouldPreventDefault', () => {
  it.each([' ', 'a', 'A', ';', "'", '/', 'q', '1', 'é'])('blocks the single-character key %j', (key) => {
    expect(shouldPreventDefault(plain(key))).toBe(true);
  });

  it.each(['Tab', 'Backspace', 'Enter', 'Shift', 'Escape', 'F5', 'ArrowDown'])('lets the named key %s through', (key) => {
    expect(shouldPreventDefault(plain(key))).toBe(false);
  });

  it.each(['ctrlKey', 'altKey', 'metaKey'] as const)('lets a character through when %s is held', (flag) => {
    expect(shouldPreventDefault({ ...plain('r'), [flag]: true })).toBe(false);
  });

  it('treats an astral character as one character', () => {
    expect(shouldPreventDefault(plain('😀'))).toBe(true);
  });
});
