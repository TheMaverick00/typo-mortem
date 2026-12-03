import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  MID_SCARE_COOLDOWN_MS,
  MID_SCARE_MAX,
  MID_SCARE_START,
  midScareKind,
  midScareStep,
  segmentHitsRect,
  spiderPaths,
  type Keystroke,
  type MidScareState,
} from '../../../src/ui/midScareTrigger';

const outcome = fc.constantFrom<Keystroke>('correct', 'wrong', 'ignored');
const outcomes = fc.array(outcome, { maxLength: 80 });
const state = fc.record({ misses: fc.nat(10), count: fc.nat(3) });
const time = fc.double({ min: 0, max: 1e7, noNaN: true });

describe('mid-lesson scare trigger (property)', () => {
  it('never triggers in Haunted mode', () => {
    fc.assert(
      fc.property(state, outcome, time, fc.option(time), (s, o, now, last) => {
        expect(midScareStep(s, { mode: 'haunted', outcome: o, now, lastScareAt: last }).trigger).toBe(false);
      }),
    );
  });

  it('never triggers within the cooldown', () => {
    fc.assert(
      fc.property(state, outcome, time, fc.double({ min: 0, max: MID_SCARE_COOLDOWN_MS - 1e-6, noNaN: true }), (s, o, last, gap) => {
        expect(midScareStep(s, { mode: 'nightmare', outcome: o, now: last + gap, lastScareAt: last }).trigger).toBe(false);
      }),
    );
  });

  it('a correct key never resets the count and never triggers', () => {
    fc.assert(
      fc.property(state, fc.constantFrom('haunted' as const, 'nightmare' as const), time, fc.option(time), (s, mode, now, last) => {
        const step = midScareStep(s, { mode, outcome: 'correct', now, lastScareAt: last });
        expect(step.state.misses).toBe(s.misses);
        expect(step.trigger).toBe(false);
        expect(step.state.count).toBe(s.count);
      }),
    );
  });

  it('scares on exactly the 3rd and 6th wrong key, wherever the correct keys fall', () => {
    fc.assert(
      fc.property(outcomes, (os) => {
        let s: MidScareState = MID_SCARE_START;
        let wrong = 0;
        os.forEach((o, i) => {
          if (o === 'wrong') wrong++;
          const step = midScareStep(s, { mode: 'nightmare', outcome: o, now: i * 60_000, lastScareAt: null });
          s = step.state;
          expect(step.trigger).toBe(o === 'wrong' && (wrong === 3 || wrong === 6));
        });
      }),
    );
  });

  it('never more than 2 per lesson, however the keys go', () => {
    fc.assert(
      fc.property(outcomes, (os) => {
        let s: MidScareState = MID_SCARE_START;
        let scares = 0;
        os.forEach((o, i) => {
          // No cooldown in the way: every keystroke is a minute apart, with no earlier scare.
          const step = midScareStep(s, { mode: 'nightmare', outcome: o, now: i * 60_000, lastScareAt: null });
          s = step.state;
          if (step.trigger) scares++;
        });
        expect(scares).toBeLessThanOrEqual(MID_SCARE_MAX);
        expect(s.count).toBe(scares);
      }),
    );
  });

  it('a lesson with two scares shows both kinds', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        expect(new Set([midScareKind(seed, 0), midScareKind(seed, 1)])).toEqual(new Set(['hand', 'spiders']));
      }),
    );
  });

  it('spiders never run over the passage', () => {
    const rect = fc
      .record({ left: fc.integer({ min: 0, max: 900 }), top: fc.integer({ min: 0, max: 500 }), w: fc.integer({ min: 50, max: 700 }), h: fc.integer({ min: 30, max: 250 }) })
      .map(({ left, top, w, h }) => ({ left, top, right: left + w, bottom: top + h }));
    fc.assert(
      fc.property(fc.integer(), rect, (seed, passage) => {
        for (const p of spiderPaths(seed, 1280, 800, passage)) {
          const half = p.size / 2;
          const keepOut = { left: passage.left - half, top: passage.top - half, right: passage.right + half, bottom: passage.bottom + half };
          for (let i = 0; i < p.points.length; i++) {
            const a = p.points[Math.max(0, i - 1)]!;
            expect(segmentHitsRect(a, p.points[i]!, keepOut)).toBe(false);
          }
        }
      }),
    );
  });
});