import { describe, expect, it } from 'vitest';
import { defaultProgress, recordResult, type Progress } from '../../../src/curriculum';
import type { Result } from '../../../src/engine';
import { createMemoryAdapter, type StorageAdapter } from '../../../src/storage/adapter';
import { STORAGE_KEY } from '../../../src/storage/constants';
import { loadProgress, saveProgress } from '../../../src/storage/progressStore';

const result: Result = {
  durationMs: 30_000,
  wpm: 20,
  accuracy: 98,
  totalKeystrokes: 40,
  errorCount: 1,
  keyStats: [{ char: 'f', attempts: 4, errors: 1, meanLatencyMs: 200 }],
  errorTimeline: [1],
};

const throwing: StorageAdapter = {
  read: () => {
    throw new Error('boom');
  },
  write: () => {
    throw new Error('boom');
  },
};

const failing: StorageAdapter = { read: () => ({ ok: false }), write: () => ({ ok: false }) };

describe('loadProgress', () => {
  it('gives default progress and the notice missing when nothing is stored', () => {
    expect(loadProgress(createMemoryAdapter())).toEqual({ progress: defaultProgress(), notice: 'missing' });
  });

  it.each(['not json', '{}', 'null', '{"schemaVersion":2}'])('gives the notice corrupt for %s', (text) => {
    expect(loadProgress(createMemoryAdapter({ [STORAGE_KEY]: text }))).toEqual({
      progress: defaultProgress(),
      notice: 'corrupt',
    });
  });

  it('gives the notice unavailable when the adapter throws or reports failure', () => {
    expect(loadProgress(throwing)).toEqual({ progress: defaultProgress(), notice: 'unavailable' });
    expect(loadProgress(failing)).toEqual({ progress: defaultProgress(), notice: 'unavailable' });
  });

  it('gives the notice unavailable for an adapter that returns nothing', () => {
    const broken = { read: () => undefined, write: () => undefined } as unknown as StorageAdapter;
    expect(loadProgress(broken)).toEqual({ progress: defaultProgress(), notice: 'unavailable' });
  });

  it('gives the notice corrupt when the adapter returns a non-string value', () => {
    const odd = { read: () => ({ ok: true, value: 42 }), write: () => ({ ok: true }) } as unknown as StorageAdapter;
    expect(loadProgress(odd).notice).toBe('corrupt');
  });

  it('returns a new default progress on every failure', () => {
    const a = loadProgress(failing).progress;
    const b = loadProgress(failing).progress;
    expect(a).not.toBe(b);
  });

  it('reads from the storage key', () => {
    const keys: string[] = [];
    loadProgress({ read: (k) => (keys.push(k), { ok: true, value: null }), write: () => ({ ok: true }) });
    expect(keys).toEqual([STORAGE_KEY]);
  });
});

describe('saveProgress', () => {
  it('saves progress that loads back equal, with no notice', () => {
    const adapter = createMemoryAdapter();
    const progress: Progress = recordResult(
      { ...defaultProgress(), settings: { sound: true, mode: 'nightmare', firstRunAnswered: true } },
      result,
      { stageId: 1, kind: 'lesson', finishedAt: 5 },
    );
    expect(saveProgress(adapter, progress)).toEqual({ ok: true });
    expect(loadProgress(adapter)).toEqual({ progress, notice: null });
  });

  it('reports failure when the adapter throws, reports failure or returns nothing', () => {
    expect(saveProgress(throwing, defaultProgress())).toEqual({ ok: false });
    expect(saveProgress(failing, defaultProgress())).toEqual({ ok: false });
    const broken = { read: () => undefined, write: () => undefined } as unknown as StorageAdapter;
    expect(saveProgress(broken, defaultProgress())).toEqual({ ok: false });
  });
});
