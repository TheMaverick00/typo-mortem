// The only module that touches localStorage. Every access is inside try/catch.
import type { ReadResult, StorageAdapter, WriteResult } from './adapter';

/** The two Web Storage methods this adapter uses, so the folder needs no DOM types. */
type WebStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

/**
 * Reads globalThis.localStorage. Some browsers throw a SecurityError on this read itself
 * when storage is blocked, so callers keep it inside their try block.
 */
function webStorage(): WebStorage | undefined {
  const storage = (globalThis as { localStorage?: WebStorage }).localStorage;
  return storage ?? undefined;
}

/** An adapter over the browser's localStorage. It never throws; failures come back as { ok: false }. */
export function createLocalStorageAdapter(): StorageAdapter {
  return {
    read(key: string): ReadResult {
      try {
        const storage = webStorage();
        if (storage === undefined) return { ok: false };
        const value = storage.getItem(key);
        return { ok: true, value: typeof value === 'string' ? value : null };
      } catch {
        return { ok: false };
      }
    },
    write(key: string, value: string): WriteResult {
      try {
        const storage = webStorage();
        if (storage === undefined) return { ok: false };
        storage.setItem(key, value);
        return { ok: true };
      } catch {
        return { ok: false };
      }
    },
  };
}
