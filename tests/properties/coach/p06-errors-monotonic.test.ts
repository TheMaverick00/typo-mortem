import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { KeyHistory } from '../../../src/coach/keyHistory';
import { weaknessScores } from '../../../src/coach/weakness';
import { historyArb } from './arbitraries';

/** A history with at least one scored key, one such key, and a higher error count up to its attempts. */
const caseArb = historyArb
  .filter((h) => Object.values(h).some((r) => r.attempts >= 1))
  .chain((history) => {
    const chars = Object.keys(history).filter((c) => history[c]!.attempts >= 1);
    return fc.constantFrom(...chars).chain((char) => {
      const rec = history[char]!;
      return fc.record({
        history: fc.constant(history),
        char: fc.constant(char),
        errors: fc.integer({ min: rec.errors, max: rec.attempts }),
      });
    });
  });

describe('P6: more errors with the same attempts never lowers weakness', () => {
  it('raising one key’s errors keeps or raises its score', () => {
    fc.assert(
      fc.property(caseArb, ({ history, char, errors }) => {
        const raised: KeyHistory = { ...history, [char]: { ...history[char]!, errors } };
        expect(weaknessScores(raised)[char]!).toBeGreaterThanOrEqual(weaknessScores(history)[char]!);
      }),
    );
  });
});
