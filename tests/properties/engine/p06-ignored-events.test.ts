// P6: an ignored event leaves the session state deeply equal. (R4, R5.3, R6.3, R6.4)
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { applyEvent } from '../../../src/engine/session';
import {
  anyEventArb,
  countingKeyEventArb,
  endedStateArb,
  expectedChar,
  ignoredKeyEventArb,
  stateArb,
  timestampArb,
} from '../arbitraries';

describe('P6 ignored events leave the state deeply equal', () => {
  it('ignored keys (repeat, composing, Ctrl, Meta, Alt, Backspace, Enter, Shift, ...) at any point', () => {
    fc.assert(
      fc.property(
        stateArb().chain((s) => fc.tuple(fc.constant(s), ignoredKeyEventArb(expectedChar(s)))),
        ([s, event]) => {
          expect(applyEvent(s, event)).toEqual(s);
        },
      ),
    );
  });

  it('keys and a repeated blur while blurred', () => {
    fc.assert(
      fc.property(
        stateArb().chain((s) =>
          fc.tuple(fc.constant(s), timestampArb, countingKeyEventArb(expectedChar(s)), timestampArb),
        ),
        ([s, blurAt, event, secondBlurAt]) => {
          const blurred = s.blurred ? s : applyEvent(s, { type: 'blur', timestamp: blurAt });
          expect(applyEvent(blurred, event)).toEqual(blurred);
          expect(applyEvent(blurred, { type: 'blur', timestamp: secondBlurAt })).toEqual(blurred);
        },
      ),
    );
  });

  it('a focus while not blurred', () => {
    fc.assert(
      fc.property(stateArb(), timestampArb, timestampArb, (s, focusAt, secondFocusAt) => {
        const focused = s.blurred ? applyEvent(s, { type: 'focus', timestamp: focusAt }) : s;
        expect(applyEvent(focused, { type: 'focus', timestamp: secondFocusAt })).toEqual(focused);
      }),
    );
  });

  it('any event after the session has ended', () => {
    fc.assert(
      fc.property(
        endedStateArb().chain((s) => fc.tuple(fc.constant(s), fc.array(anyEventArb(expectedChar(s)), { minLength: 1, maxLength: 5 }))),
        ([s, events]) => {
          expect(s.status).toBe('ended');
          expect(events.reduce(applyEvent, s)).toEqual(s);
        },
      ),
    );
  });
});
