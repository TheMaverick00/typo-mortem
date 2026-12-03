import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { AUTOPSY_SITUATIONS, HOME_SITUATIONS, LINES, NIGHTMARE_LINES, pickLine } from '../../../src/coach/lines';

const situationArb = fc.constantFrom(...HOME_SITUATIONS, ...AUTOPSY_SITUATIONS);
const seedArb = fc.oneof(fc.integer(), fc.double(), fc.constantFrom(Number.NaN, Infinity, -Infinity));

describe('pickLine (property)', () => {
  it('always returns a line from the given situation', () => {
    fc.assert(
      fc.property(situationArb, seedArb, (situation, seed) => {
        expect(LINES[situation]).toContain(pickLine(situation, seed));
      }),
    );
  });

  it('in the Nightmare voice, always returns a line from the Nightmare set', () => {
    fc.assert(
      fc.property(situationArb, seedArb, (situation, seed) => {
        expect(NIGHTMARE_LINES[situation]).toContain(pickLine(situation, seed, 'nightmare'));
      }),
    );
  });

  it('is deterministic: the same situation and seed give the same line', () => {
    fc.assert(
      fc.property(situationArb, seedArb, (situation, seed) => {
        expect(pickLine(situation, seed)).toBe(pickLine(situation, seed));
      }),
    );
  });
});
