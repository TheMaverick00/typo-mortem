import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  PEEK_GAP_MS,
  PEEK_MAX_MS,
  PEEK_MIN_MS,
  peekGap,
  peekStart,
  peekStep,
  POP_COOLDOWN_MS,
  POP_GRACE_MS,
  POP_KINDS,
  POP_MAX,
  POP_FIRST_MAX_MS,
  POP_CHECK_MS,
  POP_QUIET_CHARS,
  POP_START,
  popChance,
  popKind,
  popStep,
  segmentHitsRect,
  spiderPaths,
  type MidScareKind,
  type PeekState,
  type PopInput,
  type PopState,
} from '../../../src/ui/midScareTrigger';

const seed = fc.integer();
const activeMs = fc.integer({ min: 0, max: 600_000 });
const errorTimes = fc.array(fc.integer({ min: 0, max: 600_000 }), { maxLength: 40 });
const state = fc.record({
  checks: fc.nat(300),
  count: fc.nat(5),
  last: fc.option(fc.constantFrom<MidScareKind>(...POP_KINDS)),
});

/** A whole lesson: active time rising in random steps, wrong keys sprinkled in, real time rising too. */
function runLesson(s: number, steps: readonly number[], errorsAt: readonly number[], mode: 'haunted' | 'nightmare' = 'nightmare') {
  let st: PopState = POP_START;
  let t = 0;
  let now = 0;
  let lastScareAt: number | null = null;
  const pops: { activeMs: number; now: number; kind: MidScareKind; lastScareAt: number | null }[] = [];
  for (const dt of steps) {
    t += dt;
    now += dt + 1500; // real time runs ahead of active time (pauses, pop-ups)
    const step = popStep(st, { mode, seed: s, activeMs: t, errorTimes: errorsAt.filter((e) => e <= t), now, lastScareAt, remaining: 100 });
    st = step.state;
    if (step.pop !== null) {
      pops.push({ activeMs: t, now, kind: step.pop, lastScareAt });
      lastScareAt = now;
    }
  }
  return pops;
}

const steps = fc.array(fc.integer({ min: 100, max: 4000 }), { minLength: 1, maxLength: 150 });

describe('mid-lesson pop-ups (property)', () => {
  it('never pop up in Haunted mode', () => {
    fc.assert(
      fc.property(seed, steps, errorTimes, (s, st, e) => {
        expect(runLesson(s, st, e, 'haunted')).toEqual([]);
      }),
    );
  });

  it('never pop up within the cooldown of the last scare', () => {
    fc.assert(
      fc.property(state, seed, activeMs, errorTimes, fc.double({ min: 0, max: 1e7, noNaN: true }), fc.double({ min: 0, max: POP_COOLDOWN_MS - 1e-6, noNaN: true }), (st, s, t, e, last, gap) => {
        expect(popStep(st, { mode: 'nightmare', seed: s, activeMs: t, errorTimes: e, now: last + gap, lastScareAt: last, remaining: 100 }).pop).toBeNull();
      }),
    );
  });

  it('never more than 3 per lesson, however it goes', () => {
    fc.assert(
      fc.property(seed, steps, errorTimes, (s, st, e) => {
        expect(runLesson(s, st, e).length).toBeLessThanOrEqual(POP_MAX);
      }),
    );
  });

  it('never in the first 5 seconds of active typing', () => {
    fc.assert(
      fc.property(state, seed, fc.integer({ min: 0, max: POP_GRACE_MS - 1 }), errorTimes, (st, s, t, e) => {
        expect(popStep(st, { mode: 'nightmare', seed: s, activeMs: t, errorTimes: e, now: 1e9, lastScareAt: null, remaining: 100 }).pop).toBeNull();
      }),
    );
  });

  it('never pops up with fewer than 10 characters left to type', () => {
    fc.assert(
      fc.property(state, seed, activeMs, errorTimes, fc.integer({ min: -5, max: POP_QUIET_CHARS - 1 }), (st, s, t, e, left) => {
        expect(popStep(st, { mode: 'nightmare', seed: s, activeMs: t, errorTimes: e, now: 1e9, lastScareAt: null, remaining: left }).pop).toBeNull();
      }),
    );
  });

  it('brings a first pop-up even with no mistakes, by the end of the seeded window', () => {
    fc.assert(
      fc.property(seed, (s) => {
        let st: PopState = POP_START;
        let pops = 0;
        for (let t = 250; t <= POP_FIRST_MAX_MS + POP_CHECK_MS; t += 250) {
          const step = popStep(st, { mode: 'nightmare', seed: s, activeMs: t, errorTimes: [], now: 1e9 + t, lastScareAt: null, remaining: 100 });
          st = step.state;
          if (step.pop !== null) pops++;
        }
        expect(pops).toBeGreaterThanOrEqual(1);
      }),
    );
  });

  it('more recent errors never lower the chance', () => {
    fc.assert(
      fc.property(fc.nat(100), fc.nat(100), (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        expect(popChance(hi)).toBeGreaterThanOrEqual(popChance(lo));
        expect(popChance(hi)).toBeLessThanOrEqual(1);
      }),
    );
  });

  it('a pop-up that comes with fewer recent errors also comes with more', () => {
    fc.assert(
      fc.property(state, seed, fc.integer({ min: POP_GRACE_MS, max: 600_000 }), errorTimes, fc.nat(10), (st, s, t, e, extra) => {
        const base: PopInput = { mode: 'nightmare', seed: s, activeMs: t, errorTimes: e, now: 1e9, lastScareAt: null, remaining: 100 };
        const more = [...e, ...Array.from({ length: extra }, () => t)];
        if (popStep(st, base).pop !== null) expect(popStep(st, { ...base, errorTimes: more }).pop).not.toBeNull();
      }),
    );
  });

  it('never shows the same pop-up twice in a row', () => {
    fc.assert(
      fc.property(seed, fc.nat(10), fc.option(fc.constantFrom<MidScareKind>(...POP_KINDS)), (s, i, last) => {
        const kind = popKind(s, i, last);
        expect(POP_KINDS).toContain(kind);
        expect(kind).not.toBe(last);
      }),
    );
    fc.assert(
      fc.property(seed, steps, errorTimes, (s, st, e) => {
        const kinds = runLesson(s, st, e).map((p) => p.kind);
        for (let i = 1; i < kinds.length; i++) expect(kinds[i]).not.toBe(kinds[i - 1]);
      }),
    );
  });
});

describe('peek-ins (property)', () => {
  const peekState = fc.record({
    nextAtMs: fc.integer({ min: 0, max: 600_000 }),
    lastAtMs: fc.option(fc.integer({ min: 0, max: 600_000 })),
    count: fc.nat(20),
  });

  it('never peek in Haunted mode, during a pop-up or without room', () => {
    fc.assert(
      fc.property(peekState, seed, activeMs, fc.option(fc.nat(50)), (st, s, t, err) => {
        const input = { mode: 'nightmare' as const, seed: s, activeMs: t, newError: err, popShowing: false, lastPopEndMs: null, hasRoom: true };
        expect(peekStep(st, { ...input, mode: 'haunted' }).peek).toBeNull();
        expect(peekStep(st, { ...input, popShowing: true }).peek).toBeNull();
        expect(peekStep(st, { ...input, hasRoom: false }).peek).toBeNull();
      }),
    );
  });

  it('keeps peek-ins at least 8 seconds apart and schedules the next 15 to 35 seconds on', () => {
    fc.assert(
      fc.property(seed, steps, fc.array(fc.boolean(), { maxLength: 150 }), (s, st, errs) => {
        let ps: PeekState = peekStart(s);
        expect(ps.nextAtMs).toBeGreaterThanOrEqual(PEEK_MIN_MS);
        let t = 0;
        let last: number | null = null;
        let errors = 0;
        st.forEach((dt, i) => {
          t += dt;
          const newError = errs[i] === true ? errors++ : null;
          const step = peekStep(ps, { mode: 'nightmare', seed: s, activeMs: t, newError, popShowing: false, lastPopEndMs: null, hasRoom: true });
          if (step.peek !== null) {
            if (last !== null) expect(t - last).toBeGreaterThanOrEqual(PEEK_GAP_MS);
            const gap = step.state.nextAtMs - t;
            expect(gap).toBeGreaterThanOrEqual(PEEK_MIN_MS);
            expect(gap).toBeLessThanOrEqual(PEEK_MAX_MS);
            last = t;
          }
          ps = step.state;
        });
      }),
    );
  });

  it('seeds every gap within 15 to 35 seconds', () => {
    fc.assert(
      fc.property(seed, fc.nat(100), (s, i) => {
        const g = peekGap(s, i);
        expect(g).toBeGreaterThanOrEqual(PEEK_MIN_MS);
        expect(g).toBeLessThanOrEqual(PEEK_MAX_MS);
      }),
    );
  });
});

describe('spiders (property)', () => {
  it('never run over the passage', () => {
    const rect = fc
      .record({ left: fc.integer({ min: 0, max: 900 }), top: fc.integer({ min: 0, max: 500 }), w: fc.integer({ min: 50, max: 700 }), h: fc.integer({ min: 30, max: 250 }) })
      .map(({ left, top, w, h }) => ({ left, top, right: left + w, bottom: top + h }));
    fc.assert(
      fc.property(fc.integer(), rect, (s, passage) => {
        for (const p of spiderPaths(s, 1280, 800, passage)) {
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
