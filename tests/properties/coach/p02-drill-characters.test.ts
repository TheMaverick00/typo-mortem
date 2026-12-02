import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { generateDrill } from '../../../src/coach/drill';
import { drillRequestArb } from './arbitraries';

describe('P2: a drill uses only allowed characters and single spaces', () => {
  it('has no leading, trailing or double space and 1 to min(length, 1000) characters', () => {
    fc.assert(
      fc.property(drillRequestArb, (request) => {
        const result = generateDrill(request);
        if (!result.ok) return;
        const allowed = new Set([...request.allowedKeys, ' ']);
        for (const c of result.text) expect(allowed.has(c)).toBe(true);
        expect(result.text).not.toMatch(/^ | $| {2}/);
        expect(result.text.length).toBeGreaterThanOrEqual(1);
        expect(result.text.length).toBeLessThanOrEqual(Math.min(request.length, 1000));
      }),
    );
  });
});
