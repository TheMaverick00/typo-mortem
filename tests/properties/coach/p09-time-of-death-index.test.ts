import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { timeOfDeath } from '../../../src/coach/autopsy';
import { getResult } from '../../../src/engine';
import { caseArb, finalState } from '../arbitraries';

const countArb = fc.oneof(
  { weight: 8, arbitrary: fc.nat({ max: 20 }) },
  { weight: 1, arbitrary: fc.constantFrom(Number.NaN, Infinity, -Infinity) },
  { weight: 1, arbitrary: fc.integer({ min: -5, max: -1 }) },
);

const timelineArb = fc.record({
  timeline: fc.array(countArb, { maxLength: 60 }),
  durationMs: fc.integer({ min: 0, max: 300_000 }),
});

/** Real timelines from finished engine sessions. */
const engineTimelineArb = caseArb({ allowDecreasing: false }).map(({ target, events }) => {
  const r = getResult(finalState(target, events));
  if (r === null) throw new Error('a full case must end');
  return { timeline: [...r.errorTimeline], durationMs: r.durationMs };
});

const positive = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

describe('P1: the time-of-death slice index is inside the timeline', () => {
  it('is null exactly when no slice has an error, and otherwise points at the first maximum', () => {
    fc.assert(
      fc.property(fc.oneof(timelineArb, engineTimelineArb), ({ timeline, durationMs }) => {
        const tod = timeOfDeath(timeline, durationMs);
        const counts = timeline.map(positive);
        const max = Math.max(0, ...counts);
        if (max === 0) {
          expect(tod).toBeNull();
          return;
        }
        expect(tod).not.toBeNull();
        const { index, errors, startMs, endMs } = tod!;
        expect(Number.isInteger(index)).toBe(true);
        expect(index).toBeGreaterThanOrEqual(0);
        expect(index).toBeLessThan(timeline.length);
        expect(errors).toBe(max);
        expect(errors).toBeGreaterThan(0);
        expect(counts.slice(0, index).every((c) => c < max)).toBe(true);
        expect(startMs).toBe(index * 5000);
        expect(endMs).toBeGreaterThan(startMs);
        expect(endMs).toBeLessThanOrEqual(startMs + 5000);
      }),
    );
  });
});
