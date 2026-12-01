// Self-test for the shared generators. If these constraints break,
// every property built on the generators proves nothing.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import type { EngineEvent, KeyInput, Session } from '../../src/engine/types';
import { applyEvent } from '../../src/engine/session';
import {
  MAX_TARGET_LENGTH,
  MIN_TARGET_LENGTH,
  PRINTABLE_MAX,
  PRINTABLE_MIN,
  caseArb,
  errorCount,
  finalState,
  gapInsertionPoints,
  insertGap,
  plannedCaseArb,
  prefixCaseArb,
  runStates,
  sessionFor,
  targetArb,
  type PlannedCase,
} from './arbitraries';

const hasFlag = (e: KeyInput): boolean => e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey;
const isOneChar = (key: string): boolean => [...key].length === 1;

/** Walks a planned case and fails on the first event that breaks its role. */
function checkPlan({ target, planned }: PlannedCase): void {
  let cursor = 0;
  let blurred = false;
  planned.forEach(({ role, event }, i) => {
    const where = `event ${i} (${role})`;
    const expected = target[cursor];
    switch (role) {
      case 'correct':
      case 'wrong':
      case 'ignored':
      case 'while-blurred': {
        expect(event.type, where).toBe('key');
        if (event.type !== 'key') return;
        if (role === 'while-blurred') {
          expect(blurred, where).toBe(true);
          return;
        }
        expect(blurred, where).toBe(false);
        if (role === 'ignored') {
          expect(hasFlag(event) || !isOneChar(event.key), where).toBe(true);
          return;
        }
        expect(hasFlag(event), where).toBe(false);
        expect(isOneChar(event.key), where).toBe(true);
        if (role === 'correct') {
          expect(event.key, where).toBe(expected);
          cursor++;
        } else {
          expect(event.key, where).not.toBe(expected);
        }
        return;
      }
      case 'blur':
        expect(blurred, where).toBe(false);
        blurred = true;
        return;
      case 'focus':
        expect(blurred, where).toBe(true);
        blurred = false;
        return;
    }
  });
  expect(cursor).toBe(target.length);
  expect(blurred).toBe(false);
  expect(planned.at(-1)?.role).toBe('correct');
}

const isNonDecreasing = (events: readonly EngineEvent[]): boolean =>
  events.every((e, i) => i === 0 || e.timestamp >= (events[i - 1]?.timestamp ?? -Infinity));

describe('targetArb', () => {
  it('gives printable ASCII text of 1 to 200 characters', () => {
    fc.assert(
      fc.property(targetArb, (target) => {
        expect(target.length).toBeGreaterThanOrEqual(MIN_TARGET_LENGTH);
        expect(target.length).toBeLessThanOrEqual(MAX_TARGET_LENGTH);
        for (const ch of target) {
          const code = ch.charCodeAt(0);
          expect(code).toBeGreaterThanOrEqual(PRINTABLE_MIN);
          expect(code).toBeLessThanOrEqual(PRINTABLE_MAX);
        }
      }),
    );
  });
});

describe('plannedCaseArb', () => {
  it.each([true, false])(
    'every event matches its role and the sequence finishes the target (allowDecreasing=%s)',
    (allowDecreasing) => {
      fc.assert(fc.property(plannedCaseArb({ allowDecreasing }), checkPlan));
    },
  );

  it('gives only non-decreasing timestamps when decreasing is not allowed', () => {
    fc.assert(
      fc.property(caseArb({ allowDecreasing: false }), ({ events }) => {
        expect(isNonDecreasing(events)).toBe(true);
      }),
    );
  });

  it('sometimes gives decreasing timestamps by default', () => {
    const samples = fc.sample(caseArb(), { numRuns: 200, seed: 42 });
    expect(samples.some(({ events }) => !isNonDecreasing(events))).toBe(true);
  });

  it('sometimes includes blur/focus gaps, wrong keys and ignored events', () => {
    const roles = new Set(fc.sample(plannedCaseArb(), { numRuns: 200, seed: 42 }).flatMap((c) => c.planned.map((p) => p.role)));
    expect([...roles].sort()).toEqual(['blur', 'correct', 'focus', 'ignored', 'while-blurred', 'wrong']);
  });
});

describe('prefixCaseArb', () => {
  it('gives a strict prefix of a full sequence', () => {
    fc.assert(
      fc.property(prefixCaseArb(), ({ events, fullEvents }) => {
        expect(events.length).toBeLessThan(fullEvents.length);
        expect(events).toEqual(fullEvents.slice(0, events.length));
      }),
    );
  });
});

describe('gap insertion', () => {
  it('never offers a point inside an existing blur, and always offers the start and the end', () => {
    fc.assert(
      fc.property(caseArb(), ({ events }) => {
        const points = gapInsertionPoints(events);
        expect(points).toContain(0);
        expect(points).toContain(events.length);
        for (const p of points) {
          const before = events.slice(0, p);
          const blurs = before.filter((e) => e.type === 'blur').length;
          const focuses = before.filter((e) => e.type === 'focus').length;
          expect(blurs).toBe(focuses);
        }
      }),
    );
  });

  it('inserts blur and focus at the point and shifts later events by the gap', () => {
    fc.assert(
      fc.property(
        caseArb().chain((c) =>
          fc.tuple(fc.constant(c), fc.constantFrom(...gapInsertionPoints(c.events)), fc.nat({ max: 60_000 })),
        ),
        ([{ events }, index, gapMs]) => {
          const gapped = insertGap(events, index, gapMs);
          expect(gapped).toHaveLength(events.length + 2);
          expect(gapped.slice(0, index)).toEqual(events.slice(0, index));
          const blur = gapped[index];
          const focus = gapped[index + 1];
          expect(blur?.type).toBe('blur');
          expect(focus?.type).toBe('focus');
          expect((focus?.timestamp ?? NaN) - (blur?.timestamp ?? NaN)).toBe(gapMs);
          gapped.slice(index + 2).forEach((e, i) => {
            const original = events[index + i];
            expect(e).toEqual({ ...original, timestamp: (original?.timestamp ?? NaN) + gapMs });
          });
        },
      ),
    );
  });

  it('rejects a point inside an existing blur and a negative gap', () => {
    const events: EngineEvent[] = [
      { type: 'blur', timestamp: 0 },
      { type: 'focus', timestamp: 10 },
    ];
    expect(() => insertGap(events, 1, 5)).toThrow(RangeError);
    expect(() => insertGap(events, 0, -1)).toThrow(RangeError);
    expect(insertGap(events, 2, 5)).toHaveLength(4);
  });
});

describe('runner', () => {
  it('returns the new session and then the state after each event', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const states = runStates(target, events);
        expect(states).toHaveLength(events.length + 1);
        expect(states[0]).toEqual(sessionFor(target));
        events.forEach((event, i) => {
          expect(states[i + 1]).toEqual(applyEvent(states[i] as Session, event));
        });
      }),
    );
  });

  it('ends the session on the last event of a full sequence, and only there', () => {
    fc.assert(
      fc.property(caseArb(), ({ target, events }) => {
        const states = runStates(target, events);
        expect(states.slice(0, -1).every((s) => s.status === 'active')).toBe(true);
        expect(states.at(-1)?.status).toBe('ended');
      }),
    );
  });

  it('never ends the session on a strict prefix', () => {
    fc.assert(
      fc.property(prefixCaseArb(), ({ target, events }) => {
        expect(finalState(target, events).status).toBe('active');
      }),
    );
  });

  it('throws for an invalid target', () => {
    expect(() => sessionFor('')).toThrow();
  });

  it('counts missed positions', () => {
    const s = finalState('ab', [
      { type: 'key', key: 'x', timestamp: 0, repeat: false, isComposing: false, ctrlKey: false, metaKey: false, altKey: false },
    ]);
    expect(errorCount(s)).toBe(1);
    expect(errorCount(sessionFor('ab'))).toBe(0);
  });
});
