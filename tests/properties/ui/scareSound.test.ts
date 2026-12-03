import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { easeBpm, errorSoundFor, hardLimit, HEARTBEAT_MAX_BPM, HEARTBEAT_MIN_BPM, heartbeatBpm, limiterCurve, MASTER_MAX_GAIN } from '../../../src/ui/scareSound';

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

describe('the output cap (property)', () => {
  it('never lets a sample past the 0.25 master, however loud the input', () => {
    fc.assert(
      fc.property(fc.double(), (sample) => {
        expect(Math.abs(hardLimit(sample) * MASTER_MAX_GAIN)).toBeLessThanOrEqual(MASTER_MAX_GAIN);
      }),
    );
  });

  it('leaves in-range samples untouched', () => {
    fc.assert(
      fc.property(fc.double({ min: -1, max: 1, noNaN: true }), (sample) => {
        expect(hardLimit(sample)).toBe(sample);
      }),
    );
  });

  it('builds a limiter curve that stays within -1..1 and never decreases', () => {
    fc.assert(
      fc.property(fc.integer({ min: -5, max: 2048 }), (points) => {
        const curve = limiterCurve(points);
        expect(curve.length).toBeGreaterThanOrEqual(2);
        const bad = curve.findIndex((v, i) => Math.abs(v) > 1 || (i > 0 && v < curve[i - 1]!));
        expect(bad).toBe(-1);
      }),
    );
  });
});

describe('error sounds (property)', () => {
  it('never plays the same sound for two errors in a row', () => {
    fc.assert(
      fc.property(fc.nat(10_000), (n) => {
        expect(errorSoundFor(n)).not.toBe(errorSoundFor(n + 1));
      }),
    );
  });
});
