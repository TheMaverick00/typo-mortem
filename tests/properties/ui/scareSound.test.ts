import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { easeBpm, HEARTBEAT_MAX_BPM, HEARTBEAT_MIN_BPM, heartbeatBpm } from '../../../src/ui/scareSound';

const bpmArb = fc.double({ min: HEARTBEAT_MIN_BPM, max: HEARTBEAT_MAX_BPM, noNaN: true });

describe('heartbeat tempo (property)', () => {
  it('stays in 60..120 and never slows as accuracy falls', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 100, noNaN: true }), fc.double({ min: 0, max: 100, noNaN: true }), (a, b) => {
        const [lower, higher] = a <= b ? [a, b] : [b, a];
        const slow = heartbeatBpm(higher, true);
        const fast = heartbeatBpm(lower, true);
        expect(slow).toBeGreaterThanOrEqual(HEARTBEAT_MIN_BPM);
        expect(fast).toBeLessThanOrEqual(HEARTBEAT_MAX_BPM);
        expect(fast).toBeGreaterThanOrEqual(slow);
      }),
    );
  });

  it('eases smoothly: each beat moves towards the target, never past it', () => {
    fc.assert(
      fc.property(bpmArb, bpmArb, (current, target) => {
        const next = easeBpm(current, target);
        expect(Math.abs(target - next)).toBeLessThanOrEqual(Math.abs(target - current) + 1e-9);
        expect(next).toBeGreaterThanOrEqual(Math.min(current, target) - 1e-9);
        expect(next).toBeLessThanOrEqual(Math.max(current, target) + 1e-9);
      }),
    );
  });
});
