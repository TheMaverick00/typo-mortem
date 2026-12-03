import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createMemoryAdapter } from '../../../src/storage/adapter';
import { loadProgress, saveProgress } from '../../../src/storage/progressStore';
import { progressArb } from '../curriculum/arbitraries';

describe('P1: saving then loading returns equal progress', () => {
  it('any valid progress loads back equal, with no notice', () => {
    fc.assert(
      fc.property(progressArb, (progress) => {
        const adapter = createMemoryAdapter();
        expect(saveProgress(adapter, progress)).toEqual({ ok: true });
        expect(loadProgress(adapter)).toEqual({ progress, notice: null });
      }),
      { numRuns: 60 },
    );
  });
});
