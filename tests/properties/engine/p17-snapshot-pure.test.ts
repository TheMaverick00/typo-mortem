// P17: a snapshot leaves the session unchanged. (R12.5)
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { applyEvent } from '../../../src/engine/session';
import { getSnapshot } from '../../../src/engine/snapshot';
import { anyEventArb, expectedChar, stateArb, timestampArb } from '../arbitraries';

describe('P17 snapshots are pure', () => {
  it('leaves the session deeply equal, for any state and any timestamps', () => {
    fc.assert(
      fc.property(stateArb(), fc.array(timestampArb, { minLength: 1, maxLength: 10 }), (s, times) => {
        const before = structuredClone(s);
        for (const t of times) getSnapshot(s, t);
        expect(s).toEqual(before);
      }),
    );
  });

  it('does not change what the next event does', () => {
    fc.assert(
      fc.property(
        stateArb().chain((s) => fc.tuple(fc.constant(s), anyEventArb(expectedChar(s)), timestampArb)),
        ([s, event, t]) => {
          const untouched = applyEvent(structuredClone(s), event);
          getSnapshot(s, t);
          expect(applyEvent(s, event)).toEqual(untouched);
        },
      ),
    );
  });
});
