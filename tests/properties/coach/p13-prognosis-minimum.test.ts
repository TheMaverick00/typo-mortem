import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { prognosis, type TrendPoint } from '../../../src/coach/autopsy';

const valueArb = (max: number) =>
  fc.oneof(
    { weight: 9, arbitrary: fc.double({ min: 0, max, noNaN: true }) },
    { weight: 1, arbitrary: fc.constantFrom(Number.NaN, Infinity) },
  );

const pointArb: fc.Arbitrary<TrendPoint> = fc.record({
  kind: fc.constantFrom('lesson' as const, 'drill' as const),
  wpm: valueArb(150),
  accuracy: valueArb(100),
});

const usableLessons = (points: readonly TrendPoint[]) =>
  points.filter((p) => p.kind === 'lesson' && Number.isFinite(p.wpm) && Number.isFinite(p.accuracy));

describe('P5: prognosis needs 3 usable lesson results', () => {
  it('reports not enough data below 3, and otherwise uses min(5, usable lessons)', () => {
    fc.assert(
      fc.property(fc.array(pointArb, { maxLength: 12 }), (points) => {
        const have = usableLessons(points).length;
        const p = prognosis(points);
        if (have < 3) {
          expect(p).toEqual({ status: 'not-enough-data', have, need: 3 - have });
        } else {
          expect(p.status).toBe('ready');
          if (p.status === 'ready') {
            expect(p.cases).toBe(Math.min(5, have));
            expect(Number.isFinite(p.wpmChange)).toBe(true);
            expect(Number.isFinite(p.accuracyChange)).toBe(true);
          }
        }
      }),
    );
  });

  it('is unchanged by adding or removing drills', () => {
    fc.assert(
      fc.property(fc.array(pointArb, { maxLength: 12 }), (points) => {
        expect(prognosis(points)).toEqual(prognosis(points.filter((p) => p.kind === 'lesson')));
      }),
    );
  });
});
