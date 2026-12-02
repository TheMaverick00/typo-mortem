import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { formatAccuracy, formatDuration, formatWpm } from '../../../src/ui/format';

describe('format (property)', () => {
  it('formatDuration always gives m:ss.s for any value up to about 30 years', () => {
    fc.assert(
      fc.property(fc.oneof(fc.double({ max: 1e12 }), fc.constantFrom(Number.NaN, Infinity, -Infinity)), (ms) => {
        expect(formatDuration(ms)).toMatch(/^\d+:[0-5]\d\.\d$/);
      }),
    );
  });

  it('formatWpm and formatAccuracy never show NaN or Infinity', () => {
    fc.assert(
      fc.property(fc.double(), (x) => {
        expect(formatWpm(x)).not.toMatch(/NaN|Infinity/);
        expect(formatAccuracy(x)).not.toMatch(/NaN|Infinity/);
      }),
    );
  });
});
