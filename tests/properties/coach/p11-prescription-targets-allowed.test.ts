import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { prescribe } from '../../../src/coach/autopsy';
import { allowedKeys, STAGES } from '../../../src/curriculum';
import { allowedKeysArb, historyArb } from './arbitraries';

const stageKeysArb = fc.constantFrom(...STAGES.map((s) => allowedKeys(s)));

describe('P3: prescription targets are within the allowed keys', () => {
  it('targets are distinct allowed keys other than space, at most 3, and the text uses only allowed characters', () => {
    fc.assert(
      fc.property(historyArb, fc.oneof(allowedKeysArb, stageKeysArb), fc.integer(), (history, allowed, seed) => {
        const p = prescribe(history, allowed, seed);
        if (!p.ok) return;
        const allowedSet = new Set(allowed);
        expect(p.seed).toBe(seed);
        expect(p.targetKeys.length).toBeLessThanOrEqual(3);
        expect(new Set(p.targetKeys).size).toBe(p.targetKeys.length);
        for (const t of p.targetKeys) {
          expect(allowedSet.has(t)).toBe(true);
          expect(t).not.toBe(' ');
        }
        for (const c of p.text) expect(c === ' ' || allowedSet.has(c)).toBe(true);
      }),
    );
  });
});
