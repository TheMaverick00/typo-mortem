import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { generateDrill } from '../../../src/coach/drill';
import { drillRequestArb } from './arbitraries';

describe('P4: the same request gives the same drill', () => {
  it('two calls with equal requests return equal results', () => {
    fc.assert(
      fc.property(drillRequestArb, (request) => {
        const copy = { ...request, allowedKeys: [...request.allowedKeys], targetKeys: [...request.targetKeys] };
        expect(generateDrill(copy)).toEqual(generateDrill(request));
      }),
    );
  });
});
