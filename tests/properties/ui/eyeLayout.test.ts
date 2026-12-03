import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { EYES_BOTTOM, EYES_MAX, EYES_TOP, eyeCount, eyeLayout } from '../../../src/ui/eyeLayout';

const seed = fc.integer({ min: 0, max: 2 ** 31 - 1 });

describe('eyes in the dark (property)', () => {
  it('only ever opens more pairs as errors build, never more than the cap', () => {
    fc.assert(
      fc.property(fc.nat(200), fc.nat(200), (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        expect(eyeCount('nightmare', lo)).toBeLessThanOrEqual(eyeCount('nightmare', hi));
        expect(eyeCount('nightmare', hi)).toBeLessThanOrEqual(EYES_MAX);
        expect(eyeCount('haunted', hi)).toBe(0);
      }),
    );
  });

  it('keeps every pair inside its margin and band, and the same seed gives the same layout', () => {
    fc.assert(
      fc.property(seed, (s) => {
        const layout = eyeLayout(s);
        expect(layout).toEqual(eyeLayout(s));
        for (const p of layout) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x).toBeLessThan(1);
          expect(p.y).toBeGreaterThanOrEqual(EYES_TOP);
          expect(p.y).toBeLessThanOrEqual(EYES_BOTTOM);
          expect(p.scale).toBeGreaterThanOrEqual(0.6);
          expect(p.scale).toBeLessThanOrEqual(1);
          expect(p.blinkOffsetS).toBeLessThan(p.blinkS);
        }
      }),
    );
  });

  it('never stacks two pairs on one side: each sits in its own band', () => {
    fc.assert(
      fc.property(seed, (s) => {
        const band = (EYES_BOTTOM - EYES_TOP) / Math.ceil(EYES_MAX / 2);
        for (const side of ['left', 'right'] as const) {
          const ys = eyeLayout(s).filter((p) => p.side === side).map((p) => p.y).sort((a, b) => a - b);
          for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeGreaterThan(band * 0.3 - 1e-9);
        }
      }),
    );
  });
});