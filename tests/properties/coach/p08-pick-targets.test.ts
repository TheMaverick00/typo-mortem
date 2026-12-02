import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { pickTargets } from '../../../src/coach/targets';
import { weaknessScores } from '../../../src/coach/weakness';
import { allowedKeysArb, historyArb } from './arbitraries';

describe('P8: pickTargets returns min(3, allowed keys other than space) distinct keys', () => {
  it('never picks space, and scored keys come first, sorted by weakness', () => {
    fc.assert(
      fc.property(historyArb, allowedKeysArb, (history, allowedKeys) => {
        const scores = weaknessScores(history);
        const targets = pickTargets(scores, history, allowedKeys);
        const allowed = new Set(allowedKeys.filter((k) => k !== ' '));

        expect(targets.length).toBe(Math.min(3, allowed.size));
        expect(new Set(targets).size).toBe(targets.length);
        for (const t of targets) expect(allowed.has(t)).toBe(true);

        const isScored = (k: string) => Object.hasOwn(scores, k);
        const firstUnscored = targets.findIndex((t) => !isScored(t));
        const scoredPart = firstUnscored === -1 ? targets : targets.slice(0, firstUnscored);
        // Every unscored target comes after every scored one.
        expect(targets.slice(scoredPart.length).every((t) => !isScored(t))).toBe(true);
        // Scored targets are in non-increasing weakness order.
        for (let i = 1; i < scoredPart.length; i++) {
          expect(scores[scoredPart[i]!]!).toBeLessThanOrEqual(scores[scoredPart[i - 1]!]!);
        }
        // No scored allowed key that was left out scores higher than the lowest picked one.
        const lowest = scoredPart.length > 0 ? scores[scoredPart[scoredPart.length - 1]!]! : -Infinity;
        for (const k of allowed) {
          if (isScored(k) && !targets.includes(k)) expect(scores[k]!).toBeLessThanOrEqual(lowest);
        }
      }),
    );
  });
});
