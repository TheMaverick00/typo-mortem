import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { isFailedCase, lastFailedStage } from '../../../src/ui/nightmare';

const modeArb = fc.constantFrom('haunted' as const, 'nightmare' as const);
const accuracyArb = fc.oneof(fc.double({ min: 0, max: 100, noNaN: true }), fc.constant(100), fc.constant(Number.NaN));
const resultArb = fc.record({ stageId: fc.integer({ min: 1, max: 3 }), accuracy: accuracyArb });

describe('isFailedCase (property)', () => {
  it('is true exactly for Nightmare mode below 100% accuracy', () => {
    fc.assert(
      fc.property(modeArb, accuracyArb, (mode, accuracy) => {
        expect(isFailedCase(mode, accuracy)).toBe(mode === 'nightmare' && !(accuracy >= 100));
      }),
    );
  });
});

describe('lastFailedStage (property)', () => {
  it('depends only on the latest case, and is its stage when that case failed', () => {
    fc.assert(
      fc.property(modeArb, fc.array(resultArb, { maxLength: 8 }), (mode, results) => {
        const latest = results.at(-1);
        const expected = latest !== undefined && isFailedCase(mode, latest.accuracy) ? latest.stageId : null;
        expect(lastFailedStage(mode, results)).toBe(expected);
      }),
    );
  });
});
