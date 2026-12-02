import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { toKeyInput } from '../../../src/ui/toKeyInput';

describe('toKeyInput (property)', () => {
  it('keeps every copied field and the timestamp unchanged', () => {
    fc.assert(
      fc.property(
        fc.record({
          key: fc.string(),
          repeat: fc.boolean(),
          isComposing: fc.boolean(),
          ctrlKey: fc.boolean(),
          metaKey: fc.boolean(),
          altKey: fc.boolean(),
        }),
        fc.double({ noNaN: true }),
        (event, timestamp) => {
          expect(toKeyInput(event, timestamp)).toEqual({ type: 'key', ...event, timestamp });
        },
      ),
    );
  });
});
