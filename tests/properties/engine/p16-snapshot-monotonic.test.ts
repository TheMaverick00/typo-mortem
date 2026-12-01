// P16: snapshot active time never decreases as timestamps increase, even after an earlier
// event timestamp. Uses decreasing timestamps on purpose. (R12.2, design decision 2)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import { getSnapshot } from '../../../src/engine/snapshot';
import type { Session } from '../../../src/engine/types';
import { caseArb, runStates, stateArb, timestampArb } from '../arbitraries';

describe('P16 snapshot active time is monotonic', () => {
  it('never decreases as the snapshot timestamp increases, for any state', () => {
    fc.assert(
      fc.property(
        stateArb({ allowDecreasing: true }),
        fc.array(timestampArb, { minLength: 2, maxLength: 20 }),
        (s, times) => {
          const sorted = [...times].sort((a, b) => a - b);
          const active = sorted.map((t) => getSnapshot(s, t).activeMs);
          return active.every((a, i) => i === 0 || a >= (active[i - 1] ?? 0));
        },
      ),
    );
  });

  // Reads each state at the timestamp of the event that produced it, but only for events the
  // engine processed: a keystroke (total keystrokes changed) or a blur/focus (blurred changed).
  // Ignored events never reach the clock, so a read at an ignored event's later timestamp is a
  // snapshot in the future, not a recorded time, and a later event may legitimately read lower.
  it('never decreases across a session when each processed event is read at its own timestamp', () => {
    fc.assert(
      fc.property(caseArb({ allowDecreasing: true }), ({ target, events }) => {
        const states = runStates(target, events);
        const active = events.flatMap((e, i) => {
          const before = states[i] as Session;
          const after = states[i + 1] as Session;
          const processed = after.totalKeystrokes !== before.totalKeystrokes || after.blurred !== before.blurred;
          return processed ? [getSnapshot(after, e.timestamp).activeMs] : [];
        });
        return active.every((a, i) => i === 0 || a >= (active[i - 1] ?? 0));
      }),
    );
  });
});
