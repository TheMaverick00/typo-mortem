// Loading and saving progress through a storage adapter. Neither function ever throws.
import { defaultProgress, type Progress } from '../curriculum';
import type { ReadResult, StorageAdapter, WriteResult } from './adapter';
import { decodeProgress, encodeProgress } from './codec';
import { STORAGE_KEY } from './constants';

/**
 * Why defaults are in use. The UI shows a notice only for 'corrupt' and 'unavailable';
 * 'missing' is a normal first visit.
 */
export type LoadNotice = 'missing' | 'corrupt' | 'unavailable';

export type LoadOutcome = { readonly progress: Progress; readonly notice: LoadNotice | null };

function fallback(notice: LoadNotice): LoadOutcome {
  return { progress: defaultProgress(), notice };
}

/** Loads saved progress. Missing, corrupt or unreadable data gives default progress and a notice. */
export function loadProgress(adapter: StorageAdapter): LoadOutcome {
  let read: ReadResult;
  try {
    read = adapter.read(STORAGE_KEY);
    // A misbehaving adapter may return anything; reading .ok on it stays inside the guard.
    if (!read.ok) return fallback('unavailable');
  } catch {
    return fallback('unavailable');
  }
  if (read.value === null) return fallback('missing');
  if (typeof read.value !== 'string') return fallback('corrupt');
  const decoded = decodeProgress(read.value);
  return decoded.ok ? { progress: decoded.progress, notice: null } : fallback('corrupt');
}

/** Saves progress. Reports failure as { ok: false } instead of throwing. */
export function saveProgress(adapter: StorageAdapter, progress: Progress): WriteResult {
  try {
    return adapter.write(STORAGE_KEY, encodeProgress(progress)).ok ? { ok: true } : { ok: false };
  } catch {
    return { ok: false };
  }
}
