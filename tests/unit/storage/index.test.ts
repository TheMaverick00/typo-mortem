import { describe, expect, it } from 'vitest';
import * as storage from '../../../src/storage';
import type { LoadNotice, LoadOutcome, ReadResult, StorageAdapter, WriteResult } from '../../../src/storage';

describe('storage public API', () => {
  it('exports exactly the public names, and keeps the codec internal', () => {
    expect(Object.keys(storage).sort()).toEqual(
      ['STORAGE_KEY', 'createLocalStorageAdapter', 'createMemoryAdapter', 'loadProgress', 'saveProgress'].sort(),
    );
  });

  it('exports the public types', () => {
    const adapter: StorageAdapter = storage.createMemoryAdapter();
    const written: WriteResult = adapter.write('k', 'v');
    const read: ReadResult = adapter.read('k');
    const outcome: LoadOutcome = storage.loadProgress(adapter);
    const notice: LoadNotice | null = outcome.notice;
    expect(written.ok && read.ok).toBe(true);
    expect(notice).toBe('missing');
  });
});
