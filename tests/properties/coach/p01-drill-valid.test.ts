import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { generateDrill } from '../../../src/coach/drill';
import { validateTarget } from '../../../src/engine/validateTarget';
import { drillRequestArb } from './arbitraries';

describe('P1: a drill always passes validateTarget', () => {
  it('every request with a printable allowed key gives ok text that validates', () => {
    fc.assert(
      fc.property(drillRequestArb, (request) => {
        const result = generateDrill(request);
        // The arbitraries only use printable ASCII, so any key other than space makes a drill possible.
        expect(result.ok).toBe(request.allowedKeys.some((k) => k !== ' '));
        if (result.ok) expect(validateTarget(result.text)).toEqual({ ok: true });
      }),
    );
  });
});
