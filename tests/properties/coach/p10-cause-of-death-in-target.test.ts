import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { causeOfDeath } from '../../../src/coach/autopsy';
import { getResult } from '../../../src/engine';
import { caseArb, finalState } from '../arbitraries';

/** A finished engine case: its target and its result. */
const finishedArb = caseArb().map(({ target, events }) => {
  const result = getResult(finalState(target, events));
  if (result === null) throw new Error('a full case must end');
  return { target, result };
});

describe('P2: the cause of death is a character in the case target', () => {
  it('always exists, is in the target, and is not space when another character exists', () => {
    fc.assert(
      fc.property(finishedArb, ({ target, result }) => {
        const cause = causeOfDeath(result);
        expect(cause).not.toBeNull();
        expect(cause!.char).toHaveLength(1);
        expect(target.includes(cause!.char)).toBe(true);
        if ([...target].some((c) => c !== ' ')) expect(cause!.char).not.toBe(' ');
        const stat = result.keyStats.find((s) => s.char === cause!.char);
        expect(cause).toMatchObject({ char: stat!.char, errors: stat!.errors, attempts: stat!.attempts });
      }),
    );
  });
});
