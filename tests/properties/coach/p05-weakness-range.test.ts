import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { weaknessScores } from '../../../src/coach/weakness';
import { historyArb } from './arbitraries';

describe('P5: weakness is always in [0, 1]', () => {
  it('scores every key with attempts, and every score is in [0, 1]', () => {
    fc.assert(
      fc.property(historyArb, (history) => {
        const scores = weaknessScores(history);
        for (const [char, rec] of Object.entries(history)) {
          expect(Object.hasOwn(scores, char)).toBe(rec.attempts >= 1);
        }
        for (const score of Object.values(scores)) {
          expect(Number.isFinite(score)).toBe(true);
          expect(score).toBeGreaterThanOrEqual(0);
          expect(score).toBeLessThanOrEqual(1);
        }
      }),
    );
  });
});
