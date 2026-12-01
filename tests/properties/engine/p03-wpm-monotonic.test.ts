// P3: with fixed time, more correct characters never lower WPM. (R7.1, R12.2)
import { describe, it } from 'vitest';
import fc from 'fast-check';
import { wpm } from '../../../src/engine/metrics';
import { correctCharsArb, positiveDurationMsArb } from '../arbitraries';

describe('P3 WPM is monotonic in correct characters', () => {
  it('wpm(a, ms) <= wpm(b, ms) whenever a <= b and ms > 0', () => {
    fc.assert(
      fc.property(correctCharsArb, correctCharsArb, positiveDurationMsArb, (x, y, ms) => {
        const [a, b] = x <= y ? [x, y] : [y, x];
        return wpm(a, ms) <= wpm(b, ms);
      }),
    );
  });

  it('one more correct character never lowers WPM', () => {
    fc.assert(
      fc.property(correctCharsArb, positiveDurationMsArb, (c, ms) => wpm(c, ms) <= wpm(c + 1, ms)),
    );
  });
});
