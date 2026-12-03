import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { defaultProgress } from '../../../src/curriculum';
import { createMemoryAdapter, type StorageAdapter } from '../../../src/storage/adapter';
import { decodeProgress, encodeProgress } from '../../../src/storage/codec';
import { STORAGE_KEY } from '../../../src/storage/constants';
import { loadProgress, type LoadOutcome } from '../../../src/storage/progressStore';
import { corruptTextArb } from '../curriculum/arbitraries';

/** The loaded progress is always valid: it survives an encode and decode unchanged. */
function expectValid(outcome: LoadOutcome) {
  expect(decodeProgress(encodeProgress(outcome.progress))).toEqual({ ok: true, progress: outcome.progress });
}

describe('P2: loading any random or corrupt input never throws', () => {
  it('stored text that does not decode gives default progress and the notice corrupt', () => {
    fc.assert(
      fc.property(corruptTextArb, (text) => {
        let outcome: LoadOutcome | undefined;
        expect(() => {
          outcome = loadProgress(createMemoryAdapter({ [STORAGE_KEY]: text }));
        }).not.toThrow();
        expectValid(outcome!);
        if (decodeProgress(text).ok) {
          expect(outcome!.notice).toBeNull();
        } else {
          expect(outcome).toEqual({ progress: defaultProgress(), notice: 'corrupt' });
        }
      }),
      { numRuns: 300 },
    );
  });

  it('an adapter that throws, fails or returns anything gives valid progress without throwing', () => {
    const adapterArb: fc.Arbitrary<StorageAdapter> = fc.oneof(
      fc.constant<StorageAdapter>({
        read: () => {
          throw new Error('SecurityError');
        },
        write: () => ({ ok: true }),
      }),
      fc.constant<StorageAdapter>({ read: () => ({ ok: false }), write: () => ({ ok: false }) }),
      fc.anything().map((value) => ({ read: () => value, write: () => ({ ok: true }) }) as unknown as StorageAdapter),
      fc.anything().map(
        (value) => ({ read: () => ({ ok: true, value }), write: () => ({ ok: true }) }) as unknown as StorageAdapter,
      ),
    );
    fc.assert(
      fc.property(adapterArb, (adapter) => {
        let outcome: LoadOutcome | undefined;
        expect(() => {
          outcome = loadProgress(adapter);
        }).not.toThrow();
        expectValid(outcome!);
        expect(outcome!.progress).toEqual(defaultProgress());
        expect(outcome!.notice).not.toBeNull();
      }),
      { numRuns: 300 },
    );
  });
});
