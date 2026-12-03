import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { recordResult } from '../../../src/curriculum/progress';
import { toSavedResult } from '../../../src/curriculum/results';
import { engineResultArb, kindArb, progressArb, stageIdArb } from './arbitraries';

describe('P6: recordResult keeps at most 200 results in order', () => {
  it('ends with the new result and keeps the latest earlier ones in order', () => {
    fc.assert(
      fc.property(
        progressArb,
        engineResultArb,
        fc.record({ stageId: stageIdArb, kind: kindArb, finishedAt: fc.nat() }),
        (progress, result, meta) => {
          const next = recordResult(progress, result, meta);
          expect(next.results.length).toBe(Math.min(200, progress.results.length + 1));
          expect(next.results.at(-1)).toEqual(toSavedResult(result, meta));
          const kept = next.results.length - 1;
          const expectedEarlier = kept === 0 ? [] : progress.results.slice(-kept);
          expect(next.results.slice(0, -1)).toEqual(expectedEarlier);
        },
      ),
      { numRuns: 50 },
    );
  });
});
