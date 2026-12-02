import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { charStates } from '../../../src/ui/charStates';
import { errorCount, stateArb } from '../arbitraries';

describe('charStates (property)', () => {
  it('has one view per target character, in order', () => {
    fc.assert(
      fc.property(stateArb(), (s) => {
        expect(charStates(s).map((v) => v.char).join('')).toBe(s.target);
      }),
    );
  });

  it('done plus missed equals the cursor', () => {
    fc.assert(
      fc.property(stateArb(), (s) => {
        const views = charStates(s);
        const typed = views.filter((v) => v.state === 'done' || v.state === 'missed').length;
        expect(typed).toBe(s.cursor);
      }),
    );
  });

  it('has exactly one current while active and none once ended', () => {
    fc.assert(
      fc.property(stateArb(), (s) => {
        const current = charStates(s).filter((v) => v.state === 'current').length;
        expect(current).toBe(s.status === 'active' ? 1 : 0);
      }),
    );
  });

  it('missed plus a flagged current equals the engine error count', () => {
    fc.assert(
      fc.property(stateArb(), (s) => {
        const flagged = charStates(s).filter((v) => v.hasError).length;
        expect(flagged).toBe(errorCount(s));
      }),
    );
  });
});
