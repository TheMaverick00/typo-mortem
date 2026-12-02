import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { drillRequestArb, resultArb } from './arbitraries';

describe('coach arbitraries', () => {
  it('results have distinct chars and errors within attempts', () => {
    fc.assert(
      fc.property(resultArb, (r) => {
        expect(new Set(r.keyStats.map((s) => s.char)).size).toBe(r.keyStats.length);
        for (const s of r.keyStats) {
          expect(s.attempts).toBeGreaterThanOrEqual(1);
          expect(s.errors).toBeGreaterThanOrEqual(0);
          expect(s.errors).toBeLessThanOrEqual(s.attempts);
        }
      }),
    );
  });

  it('drill requests draw targets from the allowed keys', () => {
    fc.assert(
      fc.property(drillRequestArb, (req) => {
        expect(req.allowedKeys.length).toBeGreaterThan(0);
        expect(req.targetKeys.length).toBeLessThanOrEqual(3);
        for (const t of req.targetKeys) expect(req.allowedKeys).toContain(t);
        expect(req.length).toBeGreaterThanOrEqual(1);
        expect(req.length).toBeLessThanOrEqual(1200);
      }),
    );
  });
});
