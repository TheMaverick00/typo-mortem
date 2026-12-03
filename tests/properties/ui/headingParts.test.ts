import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { splitThemed } from '../../../src/ui/headingParts';

const word = fc.stringMatching(/^[A-Za-z][A-Za-z ,:;]{0,20}[A-Za-z]$/);

describe('splitThemed (property)', () => {
  it('round-trips "Themed (plain)"', () => {
    fc.assert(
      fc.property(word, word, (themed, plain) => {
        expect(splitThemed(`${themed} (${plain})`)).toEqual({ themed, plain });
      }),
    );
  });

  it('never loses text: a split label rebuilds to the original, an unsplit one is returned whole', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), (label) => {
        const { themed, plain } = splitThemed(label);
        if (plain === null) expect(themed).toBe(label);
        else {
          expect(label.startsWith(themed)).toBe(true);
          expect(label.endsWith(')')).toBe(true);
          expect(label).toContain(`(${plain}`.trimEnd());
          expect(plain).not.toBe('');
        }
      }),
    );
  });
});
