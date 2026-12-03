import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { STAGES } from '../../../src/curriculum/stages';
import { aroundArb, engineResultArb, stageIdArb } from './arbitraries';

describe('curriculum arbitraries', () => {
  it('stageIdArb only gives course stage ids', () => {
    const ids = new Set(STAGES.map((s) => s.id));
    fc.assert(
      fc.property(stageIdArb, (id) => {
        expect(ids.has(id)).toBe(true);
      }),
    );
  });

  it('aroundArb stays in range, is never NaN or -0, and hits the threshold', () => {
    let hit = false;
    fc.assert(
      fc.property(aroundArb(95, 0, 100), (x) => {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(100);
        expect(Object.is(x, -0)).toBe(false);
        if (x === 95) hit = true;
      }),
    );
    expect(hit).toBe(true);
  });

  it('engineResultArb gives finite metrics and a matching error count', () => {
    fc.assert(
      fc.property(engineResultArb, (r) => {
        expect(r.wpm).toBeGreaterThanOrEqual(0);
        expect(r.accuracy).toBeLessThanOrEqual(100);
        expect(Number.isInteger(r.durationMs)).toBe(true);
        expect(r.errorCount).toBe(r.keyStats.reduce((n, s) => n + s.errors, 0));
        expect(r.errorTimeline.length).toBeGreaterThan(0);
      }),
    );
  });
});
