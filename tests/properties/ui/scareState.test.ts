import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { cooldownOver, initialScare, SCARE_COOLDOWN_MS, scareReducer, type ScareEvent } from '../../../src/ui/scareState';

const eventsArb = fc.array(fc.constantFrom<ScareEvent>('dismiss', 'timeout'), { maxLength: 10 });

describe('cooldownOver (property)', () => {
  it('never lets two scares start less than 30 seconds apart', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 200_000 }), { maxLength: 20 }), (offsets) => {
        const times = [...offsets].sort((a, b) => a - b);
        let last: number | null = null;
        const shown: number[] = [];
        for (const t of times) {
          if (cooldownOver(last, t)) {
            last = t;
            shown.push(t);
          }
        }
        for (let i = 1; i < shown.length; i++) expect(shown[i]! - shown[i - 1]!).toBeGreaterThanOrEqual(SCARE_COOLDOWN_MS);
        if (times.length > 0) expect(shown[0]).toBe(times[0]);
      }),
    );
  });
});

describe('scareReducer (property)', () => {
  it('shows at most once: after any events, a failed case is done or still showing only with no events', () => {
    fc.assert(
      fc.property(fc.boolean(), eventsArb, (failed, events) => {
        const end = events.reduce(scareReducer, initialScare(failed));
        if (!failed) expect(end).toBe('none');
        else expect(end).toBe(events.length === 0 ? 'showing' : 'done');
      }),
    );
  });
});
