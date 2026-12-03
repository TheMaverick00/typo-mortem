// The storage adapter that every storage function receives as a parameter.

export type ReadResult = { readonly ok: true; readonly value: string | null } | { readonly ok: false };
export type WriteResult = { readonly ok: true } | { readonly ok: false };

/**
 * A minimal key-value store. Adapters report failures as values; the storage logic still
 * guards every call in case an adapter throws.
 */
export type StorageAdapter = {
  /** The stored string, or null when nothing is stored under the key. */
  readonly read: (key: string) => ReadResult;
  readonly write: (key: string, value: string) => WriteResult;
};

/** An in-memory adapter, for tests and as a fallback when browser storage is unavailable. */
export function createMemoryAdapter(initial: Readonly<Record<string, string>> = {}): StorageAdapter {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    read: (key) => ({ ok: true, value: store.get(key) ?? null }),
    write: (key, value) => {
      store.set(key, value);
      return { ok: true };
    },
  };
}
