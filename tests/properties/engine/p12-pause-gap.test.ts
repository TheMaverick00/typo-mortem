// P12: a blur/focus gap with no keys inside leaves the duration unchanged. (R6.1, R8.1)
// Generated with allowDecreasing: false. Real timestamps come from performance.now(), which is
// monotonic. With decreasing timestamps the clamping rule can legitimately make a gap change
// the duration (see the P12 note in design.md). P13 and P16 cover decreasing timestamps.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { getResult } from '../../../src/engine/result';
import { finalState, gappedCaseArb } from '../arbitraries';

describe('P12 a pause gap does not change the duration', () => {
  it('gives the same durationMs with and without an inserted blur/focus gap', () => {
    fc.assert(
      fc.property(gappedCaseArb({ allowDecreasing: false }), ({ target, events, gapped }) => {
        const plain = getResult(finalState(target, events));
        const withGap = getResult(finalState(target, gapped));
        expect(plain).not.toBeNull();
        expect(withGap?.durationMs).toBe(plain?.durationMs);
      }),
    );
  });

  it('also leaves WPM, latencies and the error timeline unchanged', () => {
    fc.assert(
      fc.property(gappedCaseArb({ allowDecreasing: false }), ({ target, events, gapped }) => {
        expect(getResult(finalState(target, gapped))).toEqual(getResult(finalState(target, events)));
      }),
    );
  });
});
