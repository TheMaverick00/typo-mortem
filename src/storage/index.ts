// Public API of storage. Pure TypeScript except the localStorage adapter, which guards every access.
export { STORAGE_KEY } from './constants';
export { createMemoryAdapter } from './adapter';
export { createLocalStorageAdapter } from './localStorageAdapter';
export { loadProgress, saveProgress } from './progressStore';
export type { StorageAdapter, ReadResult, WriteResult } from './adapter';
export type { LoadNotice, LoadOutcome } from './progressStore';
