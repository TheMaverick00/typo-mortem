import { describe, it } from 'vitest';
import fc from 'fast-check';

describe('sample property test', () => {
  it('reversing an array twice returns the original', () => {
    fc.assert(
      fc.property(fc.array(fc.integer()), (xs) => {
        const twice = [...xs].reverse().reverse();
        return twice.length === xs.length && twice.every((x, i) => x === xs[i]);
      }),
    );
  });
});
