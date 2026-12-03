import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  cooldownOver,
  initialScare,
  PAUSE_MAX_MS,
  PAUSE_MIN_MS,
  pauseMs,
  SCARE_COOLDOWN_MS,
  scareReducer,
  type ScareEvent,
  type ScarePhase,
} from '../../../src/ui/scareState';

const eventsArb = fc.array(fc.constantFrom<ScareEvent>('reveal', 'dismiss', 'timeout'), { maxLength: 10 });

describe('pauseMs (property)', () => {
  it('is always 800 to 1500 ms, the same for the same seed', () => {
    fc.assert(
      fc.property(fc.oneof(fc.integer(), fc.double(), fc.constant(Number.NaN)), (seed) => {
        const ms = pauseMs(seed);
        expect(Number.isInteger(ms)).toBe(true);
        expect(ms).toBeGreaterThanOrEqual(PAUSE_MIN_MS);
        expect(ms).toBeLessThanOrEqual(PAUSE_MAX_MS);
        expect(pauseMs(seed)).toBe(ms);
      }),
    );
  });
});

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
  it('only ever moves forward: none stays none; pause, showing, done never go back', () => {
    const order: Record<ScarePhase, number> = { none: -1, pause: 0, showing: 1, done: 2 };
    fc.assert(
      fc.property(fc.boolean(), eventsArb, (failed, events) => {
        let phase = initialScare(failed);
        let showings = phase === 'showing' ? 1 : 0;
        for (const event of events) {
          const next = scareReducer(phase, event);
          if (!failed) expect(next).toBe('none');
          else expect(order[next]).toBeGreaterThanOrEqual(order[phase]);
          if (next === 'showing' && phase !== 'showing') showings++;
          phase = next;
        }
        expect(showings).toBeLessThanOrEqual(1);
      }),
    );
  });
});
