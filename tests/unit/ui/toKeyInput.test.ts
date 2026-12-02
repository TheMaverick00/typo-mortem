import { describe, expect, it } from 'vitest';
import { toKeyInput, type KeyEventFields } from '../../../src/ui/toKeyInput';

const base: KeyEventFields = {
  key: 'a',
  repeat: false,
  isComposing: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
};

describe('toKeyInput', () => {
  it('copies a plain key with the given timestamp', () => {
    expect(toKeyInput(base, 123.5)).toEqual({
      type: 'key',
      key: 'a',
      timestamp: 123.5,
      repeat: false,
      isComposing: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
    });
  });

  it('copies every flag', () => {
    const input = toKeyInput(
      { key: 'Shift', repeat: true, isComposing: true, ctrlKey: true, metaKey: true, altKey: true },
      0,
    );
    expect(input).toMatchObject({ key: 'Shift', repeat: true, isComposing: true, ctrlKey: true, metaKey: true, altKey: true });
  });

  it('copies Space as a single space character', () => {
    expect(toKeyInput({ ...base, key: ' ' }, 1).key).toBe(' ');
  });

  it('copies only the engine fields from a richer event object', () => {
    const rich = { ...base, code: 'KeyA', timeStamp: 999, shiftKey: true };
    expect(Object.keys(toKeyInput(rich, 5)).sort()).toEqual(
      ['altKey', 'ctrlKey', 'isComposing', 'key', 'metaKey', 'repeat', 'timestamp', 'type'],
    );
  });
});
